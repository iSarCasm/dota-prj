require "test_helper"

class MatchesControllerTest < ActionDispatch::IntegrationTest
  include Devise::Test::IntegrationHelpers

  setup do
    user = users(:one)
    sign_in user
    account = OpenDotaApi.steam64id_to_32id(steam64id: user.steam_id)
    players = [
      { player_slot: 0, hero_id: 1, gold_per_min: 345 },
      { player_slot: 128, hero_id: 2, account_id: account, gold_per_min: 678 }
    ]
    CachedMatchDetail.create!(match_id: "123", payload: { match_id: 123, players: players })
    @match = DotaMatch.create!(match_id: "123", status: "parsed", output: {
      perspectives: { "0" => { heroName: "report_zero" }, "128" => { heroName: "report_dire" } }
    })
  end

  test "defaults to the signed-in player's slot and ignores invalid selections" do
    [ nil, 99 ].each do |slot|
      get match_path(123, slot: slot)

      assert_response :success
      assert_select "select[name=slot] option", count: 2
      assert_select "option[selected][value='128']", "Axe"
      assert_includes response.body, "report_dire"
      assert_not_includes response.body, "report_zero"
    end
  end

  test "anonymous slot switches stats and report without changing playerid" do
    get match_path(123, slot: 0, playerid: 456)

    assert_response :success
    assert_select "option[selected][value='0']", "Anti-Mage"
    assert_select "input[name=playerid][value='456']"
    assert_includes response.body, "GPM:</strong> 345"
    assert_includes response.body, "report_zero"
    assert_not_includes response.body, "report_dire"
  end

  test "legacy reports only appear for the matching hero" do
    @match.update!(output: { heroName: "Axe", marker: "legacy_report" })
    get match_path(123)

    assert_includes response.body, "legacy_report"
    get match_path(123, slot: 0)

    assert_not_includes response.body, "legacy_report"
  end
end
