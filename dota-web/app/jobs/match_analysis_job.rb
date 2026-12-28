# frozen_string_literal: true

require "open3"

class MatchAnalysisJob < ApplicationJob
  queue_as :default

  PBDEMS2_MAGIC = "PBDEMS2\x00".b
  PARSER_DIR = Rails.root.join("..", "parser").expand_path

  def perform(dota_match_id)
    dota_match = DotaMatch.find_by(id: dota_match_id)
    if dota_match.blank?
      Rails.logger.error "[MatchAnalysisJob] dota_match not found for id #{dota_match_id}"
      return
    end

    api = OpenDotaApi.new
    cached = CachedReplay.find_by(match_id: dota_match.match_id.to_s)
    match_details = fetch_match_details(api, dota_match, cached)
    replay_path = prepare_replay(api, dota_match, cached, match_details["replay_url"])
    return unless replay_path

    dota_match.update(replay_file: replay_path.to_s, status: "downloaded")

    run_parser(replay_path.to_s, dota_match, match_details)
  rescue StandardError => e
    handle_failure(dota_match, e)
  end

  private

  def handle_failure(dota_match, e)
    if dota_match.present?
      mark_error!(dota_match, "Unexpected error: #{e.class}: #{e.message}", details: e.backtrace&.first(20)&.join("\n"))
    else
      Rails.logger.error "[MatchAnalysisJob] unexpected error before dota_match load: #{e.class}: #{e.message}"
      Rails.logger.error e.backtrace.first(20).join("\n") if e.backtrace.present?
    end
  end

  def fetch_match_details(api, dota_match, cached)
    unless cached.present?
      dota_match.update(status: "requesting_parse", analysis_error_message: nil, analysis_error_details: nil)
      response = api.request_parse(match_id: dota_match.match_id)
      Rails.logger.info "[MatchAnalysisJob] request_parse response: #{response}"
      sleep 2
    end
    dota_match.update(status: "fetching_match_data")
    api.get_match_details(match_id: dota_match.match_id)
  end

  def prepare_replay(api, dota_match, cached, replay_url)
    if cached&.demo_path.present? && valid_dem?(cached.demo_path)
      Rails.logger.info "[MatchAnalysisJob] using cached replay at #{cached.demo_path}"
      return Pathname(cached.demo_path)
    end

    if replay_url.blank?
      mark_error!(dota_match, "Replay URL is blank for match #{dota_match.match_id}")
      return
    end

    download_replay(api, dota_match, replay_url)
  end

  def download_replay(api, dota_match, replay_url)
    replay_path = replay_destination(dota_match)
    bz2_path = "#{replay_path}.bz2"
    dota_match.update(status: "downloading_replay")
    Rails.logger.info "[MatchAnalysisJob] downloading replay to #{bz2_path}"
    api.download_replay(replay_url: replay_url, file_name: bz2_path)

    unless decompress_replay(bz2_path, replay_path.to_s)
      mark_error!(dota_match, "Failed to decompress replay")
      return
    end
    FileUtils.rm_f(bz2_path)

    CachedReplay.find_or_initialize_by(match_id: dota_match.match_id.to_s).update!(
      zip_path: bz2_path,
      demo_path: replay_path.to_s
    )
    replay_path
  end

  def replay_destination(dota_match)
    replay_path = Rails.root.join("storage", "replays", "#{dota_match.match_id}.dem")
    FileUtils.mkdir_p(replay_path.parent)
    if File.exist?(replay_path) && !valid_dem?(replay_path)
      Rails.logger.warn "[MatchAnalysisJob] replacing invalid replay at #{replay_path}"
      FileUtils.rm_f(replay_path)
    end

    replay_path
  end

  # Replay order doesn't tell us which OpenDota slot a hero belongs to.
  def reports_by_slot(match_details, reports)
    heroes = Rails.configuration.x.constants.heroes
    match_details.fetch("players").to_h do |player|
      hero = heroes.fetch(player.fetch("hero_id").to_s)
      name = hero.fetch("name").delete_prefix("npc_dota_hero_")
      [ player.fetch("player_slot").to_s, reports.fetch(name) ]
    end
  end

  def valid_dem?(dem_path)
    return false unless File.exist?(dem_path)

    File.binread(dem_path, PBDEMS2_MAGIC.bytesize) == PBDEMS2_MAGIC
  end

  def decompress_replay(compressed_path, dem_path)
    stdout, stderr, status = decompress_data(compressed_path)
    unless status.success?
      Rails.logger.error "[MatchAnalysisJob] decompress failed: #{sanitize_parser_output(stderr)}"
      return false
    end
    unless stdout.start_with?(PBDEMS2_MAGIC)
      Rails.logger.error "[MatchAnalysisJob] decompressed replay missing PBDEMS2 header"
      return false
    end

    File.binwrite(dem_path, stdout)
    true
  end

  def decompress_data(compressed_path)
    Open3.capture3(
      "go", "run", "./cmd/replay-decompress",
      chdir: PARSER_DIR.to_s,
      binmode: true,
      stdin_data: File.binread(compressed_path)
    )
  end

  def run_parser(replay_path, dota_match, match_details)
    bin = File.expand_path(ENV.fetch("REPLAY_PARSER_BIN", PARSER_DIR.join("dota2")))
    unless File.file?(bin) && File.executable?(bin)
      mark_error!(dota_match, "Parser binary not found or not executable: #{bin}")
      return
    end

    stdout, stderr, status = execute_parser(bin, dota_match, replay_path)
    unless status.success?
      mark_error!(dota_match, "Parser failed", details: sanitize_parser_output(stderr).presence || sanitize_parser_output(stdout))
      return
    end

    save_parser_output(dota_match, match_details)
  end

  def execute_parser(bin, dota_match, replay_path)
    output_dir = Rails.root.join("storage", "replays", dota_match.match_id).to_s
    FileUtils.mkdir_p(output_dir)

    dota_match.update(status: "parsing")
    Rails.logger.info "[MatchAnalysisJob] running parser: #{bin} #{dota_match.match_id} #{replay_path} #{output_dir}"
    # Only deployment configuration selects the executable. Pass replay data as separate arguments.
    # nosemgrep: ruby.lang.security.dangerous-exec.dangerous-exec
    Open3.capture3(
      [ bin, bin ],
      dota_match.match_id.to_s,
      replay_path,
      output_dir,
      chdir: File.dirname(bin)
    )
  end

  def save_parser_output(dota_match, match_details)
    output_path = Rails.root.join("storage", "replays", dota_match.match_id, "#{dota_match.match_id}_output.json")
    output = JSON.parse(File.read(output_path))
    reports = output.fetch("perspectives")
    output["perspectives"] = reports_by_slot(match_details, reports)
    raise "Replay and match players differ" unless output["perspectives"].size == reports.size
    dota_match.update!(output: output, status: "parsed", analysis_error_message: nil, analysis_error_details: nil)
    Rails.logger.info "[MatchAnalysisJob] parse complete and saved output for match #{dota_match.match_id}"
  end

  def mark_error!(dota_match, message, details: nil)
    details_text = sanitize_parser_output(details).presence

    dota_match.update(
      status: "error",
      analysis_error_message: message,
      analysis_error_details: details_text
    )

    Rails.logger.error("[MatchAnalysisJob] #{message}")
    Rails.logger.error(details_text) if details_text.present?
  end

  def sanitize_parser_output(text)
    text.to_s.encode("UTF-8", invalid: :replace, undef: :replace, replace: "?").strip
  end
end
