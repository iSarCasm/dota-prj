class MatchesController < ApplicationController
  before_action :authenticate_user!

  def index
    api = OpenDotaApi.new

    steam_id = steam64id_for(params[:playerid]) || current_user.steam_id

    @matches = player_matches(api, steam_id).map { |match| match_row(match) }
  end

  def analyze
    match_id = params[:id].to_s
    dota_match = start_analysis(match_id)
    respond_to_analysis(match_id, dota_match)
  end

  def show
    @match_details = fetch_match_details(OpenDotaApi.new)
    return if @match_details.blank?

    @dota_match = DotaMatch.where(match_id: params[:id]).order(created_at: :desc).first
    load_players(steam64id_for(params[:playerid]) || current_user.steam_id)
    @match_summary = match_summary
    @player_summary = player_summary
  end

  private

  def player_matches(api, steam_id)
    api.get_player_matches(account_id: steam_id)
  rescue StandardError => e
    Rails.logger.error("[MatchesController#index] OpenDotaApi error: #{e.class}: #{e.message}")
    flash.now[:alert] = "Could not load matches from OpenDota."
    []
  end

  def match_row(m)
    hero = hero_for_id(m["hero_id"])
    {
      id: m["match_id"],
      hero_name: hero&.dig("localized_name") || "Unknown",
      hero_img: hero&.dig("img"),
      start_time: m["start_time"],
      duration_seconds: m["duration"],
      duration: format_duration(m["duration"]),
      result: match_result_label(radiant_win: m["radiant_win"], player_slot: m["player_slot"]),
      kda: format_kda(kills: m["kills"], deaths: m["deaths"], assists: m["assists"])
    }
  end

  def start_analysis(match_id)
    steam_id = steam64id_for(params[:playerid]) || current_user.steam_id
    account_id_32 = OpenDotaApi.steam64id_to_32id(steam64id: steam_id).to_s
    dota_match = DotaMatch.find_by(match_id: match_id)
    if dota_match.blank?
      dota_match = DotaMatch.create!(match_id: match_id, players: [ account_id_32 ], status: "init")
    else
      dota_match.update(players: [ account_id_32 ], status: "init")
    end
    MatchAnalysisJob.perform_later(dota_match.id)
    dota_match
  end

  def respond_to_analysis(match_id, dota_match)
    respond_to do |format|
      format.turbo_stream do
        render turbo_stream: turbo_stream.update(
          "analysis_output_#{match_id}",
          partial: "matches/analysis_output",
          locals: { dota_match: dota_match, match_id: match_id, playerid: params[:playerid] }
        )
      end
      format.html do
        destination = analysis_path_for(match_id)
        flash[:notice] = "Match analysis started for match #{match_id}."
        redirect_to url_from(destination) || matches_path, allow_other_host: false
      end
    end
  end

  def analysis_path_for(match_id)
    match_path(match_id, playerid: params[:playerid], slot: params[:slot])
  end

  def fetch_match_details(api)
    api.get_match_details(match_id: params[:id])
  rescue StandardError => e
    Rails.logger.error("[MatchesController#show] OpenDotaApi error: #{e.class}: #{e.message}")
    flash.now[:alert] = "Could not load match details from OpenDota."
    nil
  end

  def load_players(steam_id)
    my_account_id32 = OpenDotaApi.steam64id_to_32id(steam64id: steam_id)
    players = Array(@match_details["players"])
    @hero_options = players.map do |player|
      name = hero_for_id(player["hero_id"])&.dig("localized_name") || "Unknown"
      [ name, player["player_slot"] ]
    end
    @selected_player = players.find { |p| p["player_slot"].to_s == params[:slot] } ||
          players.find { |p| p["account_id"].to_i == my_account_id32.to_i } ||
          players.first

    @radiant_players = players.select { |p| player_radiant?(p) }
    @dire_players = players.reject { |p| player_radiant?(p) }
  end

  def match_summary
    hero = hero_for_id(@selected_player&.dig("hero_id"))
    match_metadata.merge(
      id: @match_details["match_id"] || params[:id].to_i,
      duration_seconds: @match_details["duration"],
      duration: format_duration(@match_details["duration"]),
      start_time: @match_details["start_time"],
      radiant_win: @match_details["radiant_win"],
      radiant_score: @match_details["radiant_score"],
      dire_score: @match_details["dire_score"],
      hero_name: hero&.dig("localized_name"),
      hero_img: hero&.dig("img")
    )
  end

  def match_metadata
    {
      game_mode: mode_for_id(@match_details["game_mode"])&.dig("name"),
      lobby_type: lobby_for_id(@match_details["lobby_type"])&.dig("name"),
      region: region_for_id(@match_details["region"]),
      patch: patch_for_id(@match_details["patch"])&.dig("name")
    }
  end

  def player_summary
    return {} if @selected_player.blank?

    {
      kda: format_kda(kills: @selected_player["kills"], deaths: @selected_player["deaths"], assists: @selected_player["assists"]),
      gpm: @selected_player["gold_per_min"],
      xpm: @selected_player["xp_per_min"],
      hero_damage: @selected_player["hero_damage"],
      tower_damage: @selected_player["tower_damage"],
      last_hits: @selected_player["last_hits"],
      denies: @selected_player["denies"],
      items: player_items(@selected_player)
    }
  end

  def constants
    Rails.configuration.x.constants
  end

  def hero_for_id(hero_id)
    return nil if hero_id.blank?
    constants.heroes[hero_id.to_s]
  end

  def mode_for_id(mode_id)
    return nil if mode_id.blank?
    constants.game_mode[mode_id.to_s]
  end

  def lobby_for_id(lobby_id)
    return nil if lobby_id.blank?
    constants.lobby_type[lobby_id.to_s]
  end

  def region_for_id(region_id)
    return nil if region_id.blank?
    constants.region[region_id.to_s]
  end

  def patch_for_id(patch_id)
    return nil if patch_id.blank?
    Array(constants.patch).find { |p| p["id"].to_i == patch_id.to_i }
  end

  def player_radiant?(player)
    return player["isRadiant"] if player.key?("isRadiant")
    player["player_slot"].to_i < 128
  end

  def match_result_label(radiant_win:, player_slot:)
    return "Unknown" if radiant_win.nil? || player_slot.nil?
    is_radiant = player_slot.to_i < 128
    won = (radiant_win == true && is_radiant) || (radiant_win == false && !is_radiant)
    won ? "Victory" : "Defeat"
  end

  def format_kda(kills:, deaths:, assists:)
    return nil if kills.nil? || deaths.nil? || assists.nil?
    "#{kills}/#{deaths}/#{assists}"
  end

  def format_duration(seconds)
    return nil if seconds.blank?
    secs = seconds.to_i
    minutes = secs / 60
    remaining = secs % 60
    format("%d:%02d", minutes, remaining)
  end

  def item_for_id(item_id)
    return nil if item_id.blank?

    key = constants.item_ids[item_id.to_s]
    return nil if key.blank?

    constants.items[key]
  end

  # Accepts either SteamID64 or Steam "account id" (32-bit).
  # Returns SteamID64 as an Integer, or nil if blank/invalid.
  def steam64id_for(value)
    return nil if value.blank?

    id = value.to_s.strip.to_i
    return nil if id <= 0

    steam64_base = 76_561_197_960_265_728
    id < steam64_base ? (steam64_base + id) : id
  end

  def player_items(player)
    item_ids = player.values_at(
      "item_0", "item_1", "item_2", "item_3", "item_4", "item_5",
      "backpack_0", "backpack_1", "backpack_2", "item_neutral", "item_neutral2"
    ).compact

    item_ids.map do |id|
      item = item_for_id(id)
      next if item.blank?

      { id: id, name: item["dname"] || item["name"], img: item["img"] }
    end.compact
  end
end
