module ApplicationHelper
  include DotaImagesHelper

  def hero_display_name_for_npc(npc_name)
    return npc_name if npc_name.blank?

    heroes = Rails.configuration.x.constants.heroes
    hero = heroes.values.find { |h| h["name"] == npc_name.to_s }
    hero&.dig("localized_name") || npc_name.to_s.delete_prefix("npc_dota_hero_").tr("_", " ").split.map(&:capitalize).join(" ")
  end

  def inflictor_display_name(inflictor)
    return "Auto Attack" if inflictor.to_s == "auto_attack"

    name = inflictor.to_s
    abilities = Rails.configuration.x.constants.abilities
    ability = abilities[name]
    return ability["dname"] if ability.is_a?(Hash) && ability["dname"].present?

    if name.start_with?("item_")
      item_key = name.delete_prefix("item_")
      item = Rails.configuration.x.constants.items[item_key]
      return item["dname"] if item.is_a?(Hash) && item["dname"].present?
    end

    name.tr("_", " ").split.map(&:capitalize).join(" ")
  end

  def inflictor_image_tag(inflictor, **image_tag_options)
    path = inflictor_image_path(inflictor)
    return nil if path.blank?

    image_tag(path, **image_tag_options)
  end

  def inflictor_image_path(inflictor)
    key = inflictor.to_s
    return dota_named_image_path("Blades of Attack", folders: [ "item_icons" ]) if key == "auto_attack"

    if key.start_with?("item_")
      item_key = key.delete_prefix("item_")
      item = Rails.configuration.x.constants.items[item_key]
      dname = item.is_a?(Hash) ? item["dname"] : nil
      dname = inflictor_display_name(key) if dname.blank?
      return dota_named_image_path(dname, folders: [ "item_icons", "neutral_item_icons", "recipe_item_icons" ])
    end

    ability_icon_path(key)
  end

  def ability_icon_path(ability_key)
    ability = Rails.configuration.x.constants.abilities[ability_key.to_s]
    return nil unless ability.is_a?(Hash)

    dname = ability["dname"].to_s
    return nil if dname.blank?

    @ability_icon_path_cache ||= {}
    return @ability_icon_path_cache[ability_key] if @ability_icon_path_cache.key?(ability_key)

    root = Rails.root.join("app", "assets", "images", "hero_ability_icons")
    matches = Dir.glob(root.join("**", "*#{dname}.png")).select do |abs|
      File.basename(abs, ".*").end_with?(dname)
    end
    base = matches.reject { |abs| File.basename(abs).include?("(") }
    abs = base.min_by { |p| File.basename(p).length } || matches.min_by { |p| File.basename(p).length }
    @ability_icon_path_cache[ability_key] = abs.present? ? Pathname(abs).relative_path_from(Rails.root.join("app", "assets", "images")).to_s : nil
  end
end
