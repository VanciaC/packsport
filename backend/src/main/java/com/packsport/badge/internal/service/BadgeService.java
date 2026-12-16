package com.packsport.badge.internal.service;

import com.packsport.badge.BadgeDirectory;
import com.packsport.badge.internal.model.PlayerBadge;
import com.packsport.badge.internal.repository.PlayerBadgeRepository;
import com.packsport.badge.internal.service.rule.BadgeRule;
import com.packsport.badge.internal.service.rule.PlayerRecord;
import com.packsport.player.BadgeTitles;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * US-35 (#56): the badges a player unlocked. They follow from the validated matches, so they are
 * computed again from them when read, and the rows only keep what the player cannot lose: when a
 * level was reached and whether they saw it. The first reading after this feature shipped counts
 * every past match: one "N nouveaux badges" for a regular, not a notification per badge.
 */
@Service
public class BadgeService {

    private final List<BadgeRule> catalogue;
    private final PlayerRecordAssembler records;
    private final PlayerBadgeRepository badges;
    private final PlayerDirectory players;
    private final SportCatalog sports;
    private final BadgeRarity rarity;

    public BadgeService(List<BadgeRule> rules, PlayerRecordAssembler records, PlayerBadgeRepository badges,
            PlayerDirectory players, SportCatalog sports, BadgeRarity rarity) {
        // Family first (progression on top, spec §5), then as declared in the family's order.
        this.catalogue = rules.stream()
                .sorted(Comparator.comparing(BadgeRule::family).thenComparing(BadgeService::rank))
                .toList();
        this.records = records;
        this.badges = badges;
        this.players = players;
        this.sports = sports;
        this.rarity = rarity;
    }

    /** The catalogue, in the showcase's order. */
    public List<BadgeRule> catalogue() {
        return catalogue;
    }

    /**
     * Every badge of the catalogue as the player stands with it, after bringing their unlocked
     * badges up to date with their matches.
     *
     * @return empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    @Transactional
    public Optional<List<BadgeView>> badgesOf(UUID playerId, String sportCode, Instant now) {
        String sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode)).code();
        if (players.findProfile(playerId).isEmpty()) {
            return Optional.empty();
        }
        PlayerRecord record = records.assemble(playerId, sport, now);
        Map<String, PlayerBadge> stored = badges.findByPlayerIdAndSportCode(playerId, sport).stream()
                .collect(Collectors.toMap(PlayerBadge::getCode, Function.identity()));
        List<Standing> standings = catalogue.stream().map(rule -> {
            int measure = rule.measure(record);
            int level = rule.levelAt(measure);
            PlayerBadge badge = stored.get(rule.code());
            if (level == 0) {
                // Lost: the match that gave it was deleted (spec §3.4).
                if (badge != null) {
                    badges.delete(badge);
                }
                return new Standing(rule, 0, measure, null);
            }
            if (badge == null) {
                badge = badges.save(new PlayerBadge(playerId, sport, rule.code(), level, now));
            } else {
                badge.reach(level, now);
            }
            return new Standing(rule, level, measure, badge);
        }).toList();
        // Counted once the rows are up to date, so the player is among the owners of what they have.
        BadgeRarity.Shares shares = rarity.in(sport);
        return Optional.of(standings.stream().map(standing -> standing.view(shares)).toList());
    }

    /** Where the player stands with a badge, before its rarity is known. */
    private record Standing(BadgeRule rule, int level, int measure, PlayerBadge badge) {

        BadgeView view(BadgeRarity.Shares shares) {
            return new BadgeView(rule, level, measure, badge == null ? null : badge.getUnlockedAt(),
                    badge != null && badge.isNew(), shares.of(rule.code(), Math.max(1, level)));
        }
    }

    /**
     * A player's showcase on their profile: the badges they unlocked. Empty for an unknown id or a
     * guest, who has no profile page.
     */
    @Transactional
    public Optional<List<BadgeView>> showcaseOf(UUID playerId, String sportCode, Instant now) {
        if (players.findProfile(playerId).filter(profile -> !profile.guest()).isEmpty()) {
            return Optional.empty();
        }
        return badgesOf(playerId, sportCode, now)
                .map(views -> views.stream().filter(BadgeView::unlocked).toList());
    }

    /** The player looked at their badges: the new ones are no longer news. */
    @Transactional
    public void markSeen(UUID playerId, String sportCode, Instant now) {
        String sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode)).code();
        badges.findByPlayerIdAndSportCode(playerId, sport).forEach(badge -> badge.markSeen(now));
    }

    /** The codes of the atouts the player's badges unlocked (US-56), from what is stored. */
    @Transactional(readOnly = true)
    public List<String> unlockedAtouts(UUID playerId, String sportCode) {
        Map<String, BadgeRule> byCode = catalogue.stream()
                .collect(Collectors.toMap(BadgeRule::code, Function.identity()));
        return badges.findByPlayerIdAndSportCode(playerId, sportCode).stream()
                .map(badge -> byCode.get(badge.getCode()))
                .filter(rule -> rule != null && rule.atout() != null)
                .map(BadgeRule::atout)
                .toList();
    }

    /**
     * #307: a badge the player unlocked, as the title of their card: its name and the tier they
     * reached, from what is stored. Empty if they have not unlocked it, or the badge is gone.
     */
    @Transactional(readOnly = true)
    public Optional<BadgeTitles.BadgeTitle> title(UUID playerId, String sportCode, String badgeCode) {
        return Optional.ofNullable(titles(Map.of(playerId, badgeCode), sportCode).get(playerId));
    }

    /** #331: the badge each of these players shows as their title, read together. */
    @Transactional(readOnly = true)
    public Map<UUID, BadgeTitles.BadgeTitle> titles(Map<UUID, String> badgeCodes, String sportCode) {
        Map<String, BadgeRule> byCode = rulesByCode();
        return badges.findByPlayerIdInAndSportCode(badgeCodes.keySet(), sportCode).stream()
                .filter(badge -> badge.getCode().equals(badgeCodes.get(badge.getPlayerId())))
                .filter(badge -> byCode.containsKey(badge.getCode()))
                .collect(Collectors.toMap(PlayerBadge::getPlayerId, badge -> {
                    BadgeRule rule = byCode.get(badge.getCode());
                    return new BadgeTitles.BadgeTitle(rule.title(), tier(rule, badge), rule.code(),
                            rule.family().name());
                }));
    }

    /** #300: the badges the player unlocked, from what is stored; a badge gone from the catalogue is left out. */
    @Transactional(readOnly = true)
    public List<BadgeDirectory.UnlockedBadge> unlocked(UUID playerId, String sportCode) {
        return unlocked(List.of(playerId), sportCode).getOrDefault(playerId, List.of());
    }

    /** #331: the same for several players, read together; a player without a badge is left out. */
    @Transactional(readOnly = true)
    public Map<UUID, List<BadgeDirectory.UnlockedBadge>> unlocked(Collection<UUID> playerIds, String sportCode) {
        Map<String, BadgeRule> byCode = rulesByCode();
        return badges.findByPlayerIdInAndSportCode(playerIds, sportCode).stream()
                .filter(badge -> byCode.containsKey(badge.getCode()))
                .collect(Collectors.groupingBy(PlayerBadge::getPlayerId, Collectors.mapping(badge -> {
                    BadgeRule rule = byCode.get(badge.getCode());
                    return new BadgeDirectory.UnlockedBadge(rule.code(), rule.family().name(), tier(rule, badge));
                }, Collectors.toList())));
    }

    private Map<String, BadgeRule> rulesByCode() {
        return catalogue.stream().collect(Collectors.toMap(BadgeRule::code, Function.identity()));
    }

    private static String tier(BadgeRule rule, PlayerBadge badge) {
        return rule.tier(badge.getLevel()).map(Enum::name).orElse(null);
    }

    /** #300: the name of a badge of the catalogue. */
    public Optional<String> titleOf(String badgeCode) {
        return catalogue.stream().filter(rule -> rule.code().equals(badgeCode)).map(BadgeRule::title).findFirst();
    }

    /** The order of the badges inside a family, as spec §5 lists them. */
    private static int rank(BadgeRule rule) {
        int index = ORDER.indexOf(rule.code());
        return index < 0 ? ORDER.size() : index;
    }

    private static final List<String> ORDER = List.of(
            "PROGRESS", "PEAK", "HARD_WORK", "WEAK_SPOT", "LUCID", "ALL_ROUND", "PERSONAL_BEST", "ON_THE_RISE",
            "BOUNCE_BACK", "STEADY", "SELF_AWARE", "COOL_HEAD", "UNTOUCHABLE", "FIRST_MATCH", "MATCHES", "LOYAL",
            "WEEK_STREAK", "GLOBE_TROTTER", "TRAVELLER", "NOMAD", "HOME_GROUND", "DOUBLE_WEEK", "WEEKEND",
            "SUNDAY", "EARLY_BIRD", "NIGHT_OWL", "NIGHT_CREATURE", "VETERAN", "TWO_YEARS", "IMMORTAL",
            "FIRST_GOAL", "GOALS", "ASSISTS",
            "HAT_TRICK", "TRIGGER", "FESTIVAL", "PLAYMAKER", "COMPLETE", "SWISS_KNIFE", "SCORING_RUN", "WINS",
            "WIN_STREAK", "UNBEATEN", "FORTRESS", "STEAMROLLER", "TERROR", "NARROW", "STEEL_NERVES",
            "CLEAN_SHEET", "GREAT_WALL", "INVINCIBLE", "THOUSAND_GOALS",
            "MAN_OF_THE_MATCH", "BACK_TO_BACK", "UNSTOPPABLE", "UNSUNG",
            "HERO_IN_DEFEAT", "MASTERCLASS", "SAFE_BET", "VINTAGE", "WELL_KNOWN", "CELEBRITY", "ROCKET",
            "MAGICIAN", "CONDUCTOR", "GUNNER", "ROCK", "GLUE", "LIVING_LEGEND",
            "TEAMMATE", "DILIGENT", "RECRUIT", "ARMBAND",
            "CAPTAIN", "MULTI_TEAM", "PILLAR", "LOCKER_ROOM", "INSEPARABLE", "CLUB_LIFE", "DUO", "RIGHT_HAND",
            "MIXER", "CHAMELEON", "NETWORK", "BROTHERS",
            "NEW_YEAR", "CHRISTMAS", "VALENTINE", "APRIL_FOOL", "BASTILLE_DAY",
            "FRIDAY_13", "TEN_TEN", "NIL_NIL", "ONE_MAN_SHOW", "ANNIVERSARY", "PAYBACK", "IN_THE_SECRET");
}
