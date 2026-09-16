# matchsummary damage received proof

## What is proved

Combat-log damage taken by the analyzed hero when:

1. Sum `DOTA_COMBATLOG_DAMAGE` `value` where the target is the analyzed hero (`is_target_hero`, not illusion).
2. Credit `damage_source_name` (fallback: `attacker_name`) as the enemy hero column.
3. Skip self-damage (source hero == target hero).
4. Build an inflictor × hero matrix (rows = spell/item/auto_attack, columns = enemy sources).
5. `damage_type` maps to `physical` / `magical` / `pure` / `unknown`.

## Command

```bash
cd parser
go test ./internal/matchsummary/ -run DamageReceived -count=1
```

## Replay

- `dota-replays/8915936762.dem` — Warlock, expected total `13781`
- `dota-replays/8934466456.dem` — Phantom Assassin, expected total `17946` (matches OpenDota hero `damage_taken` sum)

## Expected output

Both `TestReplay*_DamageReceived` tests pass.
