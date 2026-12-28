require "test_helper"

class MatchAnalysisJobTest < ActiveSupport::TestCase
  test "assigns anonymous players by hero regardless of replay order" do
    details = { "players" => [
      { "hero_id" => 2, "player_slot" => 132 },
      { "hero_id" => 1, "player_slot" => 0 }
    ] }
    reports = { "antimage" => { "kills" => 3 }, "axe" => { "kills" => 7 } }

    slots = MatchAnalysisJob.new.send(:reports_by_slot, details, reports)

    assert_equal reports["axe"], slots["132"]
    assert_equal reports["antimage"], slots["0"]
    assert_raises(KeyError) { MatchAnalysisJob.new.send(:reports_by_slot, details, reports.except("axe")) }
  end
end
