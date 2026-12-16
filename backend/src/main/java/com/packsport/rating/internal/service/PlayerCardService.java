package com.packsport.rating.internal.service;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchResult;
import com.packsport.match.MatchSummary;
import com.packsport.match.PlayedMatch;
import com.packsport.player.BadgeTitles;
import com.packsport.player.CardLooks;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.model.CategoryScore;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.RatingSummary;
import com.packsport.rating.internal.model.ReceivedRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.sport.Side;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.OptionalDouble;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Builds the player card (US-29) from the ratings stored by {@link RatingService}. Nothing
 * is stored: the card is computed on each request from the ratings received in the sport.
 * Self-assessments are never read here: they don't count in the rating given by others (US-04).
 * A period keeps the matches played since its start (RG-18); each value comes with its
 * evolution over 30 days (RG-17), computed the same way without the matches of the last 30 days.
 * "Last 30 days" has none of those left, so it is compared with the 30 days before it.
 * "Last match" keeps one match and compares it with the previous one.
 * <p>
 * RG-04: while its rating window is open, a match the player has not rated in yet counts in
 * none of the periods, so no total reveals it early; the card says which match is locked.
 */
@Service
@Transactional(readOnly = true)
public class PlayerCardService {

    /** The category rated apart from the radar (§4.1). */
    static final String FAIR_PLAY = "FAIR_PLAY";

    private final PlayerRatingRepository ratings;
    private final PlayerDirectory players;
    private final SportCatalog sports;
    private final MatchDirectory matches;
    private final ManOfTheMatchService manOfTheMatch;
    private final RatingWindows windows;
    /**
     * #307: the badges shown as titles. Looked up when a card is drawn, not at startup: the badge
     * module that implements it reads ratings through this module.
     */
    private final ObjectProvider<BadgeTitles> badgeTitles;

    /** #300: how the card looks; looked up when drawn, for the same reason. */
    private final ObjectProvider<CardLooks> cardLooks;

    public PlayerCardService(PlayerRatingRepository ratings, PlayerDirectory players, SportCatalog sports,
            MatchDirectory matches, ManOfTheMatchService manOfTheMatch, RatingWindows windows,
            ObjectProvider<BadgeTitles> badgeTitles, ObjectProvider<CardLooks> cardLooks) {
        this.badgeTitles = badgeTitles;
        this.cardLooks = cardLooks;
        this.ratings = ratings;
        this.windows = windows;
        this.players = players;
        this.sports = sports;
        this.matches = matches;
        this.manOfTheMatch = manOfTheMatch;
    }

    /** The all-time card, the default one. */
    public Optional<PlayerCard> card(UUID playerId, String sportCode) {
        return card(playerId, sportCode, CardPeriod.ALL_TIME, Instant.now());
    }

    /**
     * @return the card over {@code period}, or empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    public Optional<PlayerCard> card(UUID playerId, String sportCode, CardPeriod period) {
        return card(playerId, sportCode, period, null, Instant.now());
    }

    /**
     * The card of one match (US-18): its ratings only, compared with the match before it.
     *
     * @return empty if no player has this id
     * @throws MatchCardNotFoundException if the player was not rated in it, or it is locked (RG-04)
     */
    public Optional<PlayerCard> matchCard(UUID playerId, String sportCode, UUID matchId) {
        return card(playerId, sportCode, CardPeriod.MATCH, matchId, Instant.now());
    }

    Optional<PlayerCard> card(UUID playerId, String sportCode, CardPeriod period, Instant now) {
        return card(playerId, sportCode, period, null, now);
    }

    /** @param matchId the match of a {@link CardPeriod#MATCH} card; ignored for the others */
    Optional<PlayerCard> card(UUID playerId, String sportCode, CardPeriod period, UUID matchId, Instant now) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        return players.findProfile(playerId).map(profile -> {
            Counted counted = counted(profile, sport.code(), now);
            List<PlayerCard.Lock> locks = counted.locks();
            List<PlayerRating> all = counted.ratings();
            Map<UUID, Instant> playedAt = counted.playedAt();
            Selection selection = switch (period) {
                case LAST_MATCH -> oneMatch(all, playedAt, null);
                case MATCH -> {
                    Selection one = oneMatch(all, playedAt, matchId);
                    if (one.matchId() == null) {
                        throw new MatchCardNotFoundException(matchId);
                    }
                    yield one;
                }
                case LAST_30_DAYS -> last30Days(all, playedAt, now);
                case ALL_TIME, SEASON ->
                        sincePeriodStart(all, playedAt, period.start(now, sport.seasonStartMonth()), now);
            };
            List<PlayerRating> received = selection.received();

            Snapshot current = snapshot(sport, received);
            Snapshot earlier = snapshot(sport, selection.before());

            List<SportConfig.Category> radar = sport.radarCategories();
            List<PlayerCard.Line> categories = new ArrayList<>();
            for (int i = 0; i < radar.size(); i++) {
                categories.add(line(radar.get(i), current.summary().categories().get(i),
                        earlier.summary().categories().get(i)));
            }
            PlayerCard.Line fairPlay = fairPlayCategory(sport)
                    .map(category -> line(category, current.fairPlay().orElseThrow(),
                            earlier.fairPlay().orElseThrow()))
                    .orElse(null);

            int ratedBy = (int) received.stream().map(PlayerRating::getRaterId).distinct().count();
            int matchesRated = (int) received.stream().map(PlayerRating::getMatchId).distinct().count();
            OptionalDouble overall = current.summary().overall();
            List<PlayedMatch> playedInSport = matches.playedBy(playerId, sport.code());
            List<PlayedMatch> played = playedInPeriod(playedInSport, period, selection);
            boolean showTitles = profile.showManOfTheMatch();
            Optional<BadgeTitles.BadgeTitle> title = cardTitle(sport, playerId, profile.cardAtout(sport.code()));
            return new PlayerCard(profile, sport.code(), period, selection.periodStart(), ratedBy, matchesRated,
                    overall, RatingCalculator.change(overall, earlier.summary().overall()), categories, fairPlay,
                    title.map(BadgeTitles.BadgeTitle::title).orElse(null),
                    title.map(_ -> profile.cardAtout(sport.code())).orElse(null),
                    title.map(BadgeTitles.BadgeTitle::tier).orElse(null),
                    title.map(BadgeTitles.BadgeTitle::code).orElse(null),
                    title.map(BadgeTitles.BadgeTitle::family).orElse(null), played.size(), statTotals(sport, played),
                    showTitles ? titles(playerId, played) : null,
                    record(played),
                    locks.isEmpty() ? null : locks.get(0),
                    period.spansMatches() ? List.of() : signedRatings(sport, received),
                    !period.spansMatches() && counted.withheld().contains(selection.matchId()),
                    period.spansMatches()
                            ? earlier(sport, playerId, playedEarlier(playedInSport, period, selection, now), showTitles)
                            : null,
                    cardLooks.getObject().of(playerId, sport.code()));
        });
    }

    private int titles(UUID playerId, List<PlayedMatch> played) {
        return manOfTheMatch.titlesOf(playerId, played.stream().map(PlayedMatch::matchId).toList());
    }

    private PlayerCard.Earlier earlier(SportConfig sport, UUID playerId, List<PlayedMatch> played, boolean showTitles) {
        return new PlayerCard.Earlier(played.size(), statTotals(sport, played),
                showTitles ? titles(playerId, played) : null);
    }

    /**
     * US-36: the matches the card is compared with, the window of the evolution (RG-17). For
     * LAST_30_DAYS, days 31 to 60; for the other periods, the matches of the period played more
     * than 30 days ago (every one before that for ALL_TIME).
     */
    private static List<PlayedMatch> playedEarlier(List<PlayedMatch> played, CardPeriod period, Selection selection,
            Instant now) {
        Instant until = now.minus(CardPeriod.EVOLUTION_SPAN);
        Instant from = period == CardPeriod.LAST_30_DAYS ? until.minus(CardPeriod.EVOLUTION_SPAN)
                : selection.periodStart();
        return played.stream()
                .filter(match -> match.playedAt().isBefore(until))
                .filter(match -> from == null || !match.playedAt().isBefore(from))
                .toList();
    }

    /**
     * RG-04: the matches of the sport whose rating window is open and in which the player has not
     * rated enough players yet, latest played first.
     */
    private List<PlayerCard.Lock> locks(UUID playerId, String sportCode, Instant now) {
        return matches.findAttendedRatingOpenedAfter(playerId, now.minus(RatingWindow.DURATION)).stream()
                .filter(match -> match.sportCode().equals(sportCode))
                .filter(match -> windows.isOpen(match, now))
                .flatMap(match -> lockOf(match, playerId).stream())
                .toList();
    }

    private Optional<PlayerCard.Lock> lockOf(MatchSummary match, UUID playerId) {
        int rateable = match.sides().size() - 1;
        int rated = (int) ratings.countByMatchIdAndRaterId(match.id(), playerId);
        if (RatingUnlock.isUnlocked(true, false, rated, rateable)) {
            return Optional.empty();
        }
        return Optional.of(new PlayerCard.Lock(match.id(), match.playedAt(),
                windows.closesAt(match).orElseThrow(), rated, RatingUnlock.required(rateable)));
    }

    /**
     * The card history (US-18): the matches of the period the player was rated in, latest first,
     * each with its own overall rating; a locked match (RG-04) is listed without it.
     *
     * @param period one that spans matches: ALL_TIME, SEASON or LAST_30_DAYS
     * @return empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    public Optional<CardHistory> history(UUID playerId, String sportCode, CardPeriod period, Instant now) {
        if (!period.spansMatches()) {
            throw new IllegalArgumentException("The history lists matches over a period, not " + period);
        }
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        return players.findProfile(playerId).map(profile -> {
            Counted counted = counted(profile, sport.code(), now);
            Optional<Instant> start = period.start(now, sport.seasonStartMonth());
            Map<UUID, List<PlayerRating>> byMatch = counted.ratings().stream()
                    .collect(Collectors.groupingBy(PlayerRating::getMatchId));
            Set<UUID> lockedIds = counted.locks().stream().map(PlayerCard.Lock::matchId).collect(Collectors.toSet());
            Set<UUID> ids = new HashSet<>(byMatch.keySet());
            ids.addAll(lockedIds);
            Map<UUID, MatchSummary> summaries = matches.findSummaries(ids);
            Map<UUID, PlayedMatch> played = matches.playedBy(playerId, sport.code()).stream()
                    .collect(Collectors.toMap(PlayedMatch::matchId, match -> match));
            Map<UUID, List<UUID>> winners = profile.showManOfTheMatch() ? manOfTheMatch.winnersOf(ids) : null;
            List<CardHistory.Entry> entries = summaries.values().stream()
                    .filter(match -> start.isEmpty() || !match.playedAt().isBefore(start.get()))
                    .filter(match -> match.attended(playerId))
                    .sorted(Comparator.comparing(MatchSummary::playedAt)
                            .thenComparing(MatchSummary::id)
                            .reversed())
                    .map(match -> {
                        boolean locked = lockedIds.contains(match.id());
                        // A locked match shows nothing (RG-04): no snapshot of its ratings.
                        RatingSummary summary = locked ? null : snapshot(sport, byMatch.get(match.id())).summary();
                        OptionalDouble overall = locked ? OptionalDouble.empty() : summary.overall();
                        List<CardHistory.CategoryValue> categories = new ArrayList<>();
                        List<SportConfig.Category> radar = sport.radarCategories();
                        for (int i = 0; i < radar.size(); i++) {
                            categories.add(new CardHistory.CategoryValue(radar.get(i).code(),
                                    locked ? OptionalDouble.empty() : summary.categories().get(i).value()));
                        }
                        Side side = match.sideOf(playerId).orElseThrow();
                        PlayedMatch own = played.get(match.id());
                        return new CardHistory.Entry(match.id(), match.playedAt(), match.location(), side,
                                nameOf(match, side), nameOf(match, side == Side.A ? Side.B : Side.A), match.score(),
                                own == null ? null : own.result(), overall, locked, categories,
                                statTotals(sport, own == null ? List.of() : List.of(own)),
                                winners == null ? null : winners.getOrDefault(match.id(), List.of()).contains(playerId));
                    })
                    .toList();
            return new CardHistory(period, start.orElse(null), entries);
        });
    }

    private static String nameOf(MatchSummary match, Side side) {
        return side == Side.A ? match.sideAName() : match.sideBName();
    }

    /**
     * US-59 (#188): what the card holds right now, to tell what is new since the player last
     * looked at it.
     *
     * @return empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    public Optional<CardContent> content(UUID playerId, String sportCode, Instant now) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        return players.findProfile(playerId).map(profile -> {
            Counted counted = counted(profile, sport.code(), now);
            return new CardContent(counted.ratings().size(),
                    oneMatch(counted.ratings(), counted.playedAt(), null).matchId());
        });
    }

    /**
     * @param ratingCount ratings the card counts, every period together
     * @param lastMatchId the match "Dernier match" shows; null without a rated match
     */
    public record CardContent(int ratingCount, UUID lastMatchId) {
    }

    /**
     * The ratings the card counts, locked matches left out (RG-04), and when their matches were played.
     *
     * @param withheld RG-05: matches whose only anonymous rating is left out until another one comes
     */
    private record Counted(List<PlayerRating> ratings, List<PlayerCard.Lock> locks, Map<UUID, Instant> playedAt,
            Set<UUID> withheld) {
    }

    private Counted counted(PlayerProfile profile, String sportCode, Instant now) {
        List<PlayerCard.Lock> locks = profile.guest() ? List.of() : locks(profile.id(), sportCode, now);
        Set<UUID> lockedIds = locks.stream().map(PlayerCard.Lock::matchId).collect(Collectors.toSet());
        List<PlayerRating> unlocked = ratings.findByRatedIdAndSportCode(profile.id(), sportCode).stream()
                .filter(rating -> !lockedIds.contains(rating.getMatchId()))
                .toList();
        Set<UUID> withheld = SignedRatings.withheldMatches(unlocked);
        List<PlayerRating> all = unlocked.stream()
                .filter(rating -> rating.isSigned() || !withheld.contains(rating.getMatchId()))
                .toList();
        Map<UUID, Instant> playedAt = matches.playedAt(
                all.stream().map(PlayerRating::getMatchId).collect(Collectors.toSet()));
        return new Counted(all, locks, playedAt, withheld);
    }

    /** US-58: the signed ratings among these, with their rater, by rater name. */
    private List<PlayerCard.SignedRating> signedRatings(SportConfig sport, List<PlayerRating> received) {
        List<String> radar = sport.radarCategories().stream().map(SportConfig.Category::code).toList();
        List<String> order = sport.ratingCategories().stream().map(SportConfig.Category::code).toList();
        return received.stream()
                .filter(PlayerRating::isSigned)
                .flatMap(rating -> players.findProfile(rating.getRaterId()).stream().map(rater -> {
                    Map<String, Double> scores = new LinkedHashMap<>();
                    order.forEach(code -> {
                        Double value = rating.getScores().get(code);
                        if (value != null) {
                            scores.put(code, value);
                        }
                    });
                    double overall = radar.stream().mapToDouble(code -> rating.getScores().getOrDefault(code, 0.0))
                            .average().orElse(0);
                    return new PlayerCard.SignedRating(rater, overall, scores);
                }))
                .sorted(Comparator.comparing(signed -> signed.rater().displayName(), String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    /**
     * The ratings the card counts, and those it is compared with for the evolution (RG-17).
     *
     * @param periodStart first instant counted, or the date of the match for one match; null if none
     * @param matchId     the match of a one-match card; null for the others, or without that match
     */
    private record Selection(List<PlayerRating> received, List<PlayerRating> before, Instant periodStart,
            UUID matchId) {
    }

    /**
     * RG-18: the matches played since the start of the period (every match without a start),
     * compared with the same card as it was 30 days ago, without the matches played since.
     */
    private static Selection sincePeriodStart(List<PlayerRating> all, Map<UUID, Instant> playedAt,
            Optional<Instant> periodStart, Instant now) {
        List<PlayerRating> received = all.stream()
                .filter(rating -> periodStart.isEmpty() || !playedAt(rating, playedAt).isBefore(periodStart.get()))
                .toList();
        Instant evolutionStart = now.minus(CardPeriod.EVOLUTION_SPAN);
        List<PlayerRating> before = received.stream()
                .filter(rating -> playedAt(rating, playedAt).isBefore(evolutionStart))
                .toList();
        return new Selection(received, before, periodStart.orElse(null), null);
    }

    /**
     * RG-17: the last 30 days, compared with the 30 days before them (days 31 to 60). Going back
     * 30 days inside the period, as for the season, would leave no match to compare with.
     */
    private static Selection last30Days(List<PlayerRating> all, Map<UUID, Instant> playedAt, Instant now) {
        Instant start = now.minus(CardPeriod.EVOLUTION_SPAN);
        Instant previousStart = start.minus(CardPeriod.EVOLUTION_SPAN);
        List<PlayerRating> received = all.stream()
                .filter(rating -> !playedAt(rating, playedAt).isBefore(start))
                .toList();
        List<PlayerRating> before = all.stream()
                .filter(rating -> playedAt(rating, playedAt).isBefore(start))
                .filter(rating -> !playedAt(rating, playedAt).isBefore(previousStart))
                .toList();
        return new Selection(received, before, start, null);
    }

    /**
     * One match the player was rated in, compared with the one played before it ("+0.5 since the
     * previous match"): the given one, or the latest without an id. Without that match, nothing.
     */
    private static Selection oneMatch(List<PlayerRating> all, Map<UUID, Instant> playedAt, UUID matchId) {
        List<UUID> rated = ratedMatchesLatestFirst(all, playedAt);
        int index = matchId == null ? 0 : rated.indexOf(matchId);
        if (index < 0 || index >= rated.size()) {
            return new Selection(List.of(), List.of(), null, null);
        }
        UUID chosen = rated.get(index);
        UUID previous = index + 1 < rated.size() ? rated.get(index + 1) : null;
        return new Selection(
                all.stream().filter(rating -> rating.getMatchId().equals(chosen)).toList(),
                all.stream().filter(rating -> rating.getMatchId().equals(previous)).toList(),
                playedAt.get(chosen),
                chosen);
    }

    /**
     * The matches these ratings come from, latest played first. Two matches at the same time are
     * ordered by id, so the order never changes between two requests.
     */
    private static List<UUID> ratedMatchesLatestFirst(List<PlayerRating> all, Map<UUID, Instant> playedAt) {
        Comparator<UUID> latestFirst = Comparator
                .comparing((UUID matchId) -> playedAt.getOrDefault(matchId, Instant.EPOCH))
                .thenComparing(Comparator.naturalOrder())
                .reversed();
        return all.stream().map(PlayerRating::getMatchId).distinct().sorted(latestFirst).toList();
    }

    /**
     * US-33: the matches of the period the player played in, whether rated or not: since its
     * start, or for one match the very match the card shows (none without a rated match).
     */
    private static List<PlayedMatch> playedInPeriod(List<PlayedMatch> played, CardPeriod period, Selection selection) {
        if (!period.spansMatches()) {
            return played.stream().filter(match -> match.matchId().equals(selection.matchId())).toList();
        }
        Instant start = selection.periodStart();
        return start == null ? played : played.stream().filter(match -> !match.playedAt().isBefore(start)).toList();
    }

    /** How the period's matches ended for the player (US-33); a match without a score counts in none. */
    private static PlayerCard.Record record(List<PlayedMatch> played) {
        return new PlayerCard.Record(
                (int) played.stream().filter(match -> match.result() == MatchResult.WIN).count(),
                (int) played.stream().filter(match -> match.result() == MatchResult.DRAW).count(),
                (int) played.stream().filter(match -> match.result() == MatchResult.LOSS).count());
    }

    /** Each stat of the sport added up over the matches (goals, assists), in the sport's order. */
    private static Map<String, Integer> statTotals(SportConfig sport, List<PlayedMatch> played) {
        Map<String, Integer> totals = new LinkedHashMap<>();
        for (SportConfig.Stat stat : sport.stats()) {
            totals.put(stat.code(), played.stream().mapToInt(match -> match.stats().getOrDefault(stat.code(), 0)).sum());
        }
        return totals;
    }

    /** The scores of a set of ratings: radar categories and overall, and fair play. */
    private record Snapshot(RatingSummary summary, Optional<CategoryScore> fairPlay) {
    }

    private static Snapshot snapshot(SportConfig sport, List<PlayerRating> ratings) {
        List<ReceivedRating> values = ratings.stream()
                .flatMap(rating -> rating.toReceivedRatings().stream())
                .toList();
        // summarize keeps the order of the codes it gets, so index i matches radarCategories().get(i).
        RatingSummary summary = RatingCalculator.summarize(
                sport.radarCategories().stream().map(SportConfig.Category::code).toList(), values);
        Optional<CategoryScore> fairPlay = fairPlayCategory(sport)
                .map(category -> RatingCalculator.categoryScore(category.code(), values));
        return new Snapshot(summary, fairPlay);
    }

    /**
     * The title the card shows under the name: an atout of the sport, or a badge the player unlocked
     * with its tier (#307). Empty without one, or if the sport no longer offers it.
     */
    private Optional<BadgeTitles.BadgeTitle> cardTitle(SportConfig sport, UUID playerId, String atoutCode) {
        if (atoutCode == null) {
            return Optional.empty();
        }
        Optional<String> badge = BadgeTitles.badgeCode(atoutCode);
        if (badge.isPresent()) {
            return badgeTitles.getObject().of(playerId, sport.code(), badge.get());
        }
        // An atout a badge unlocks has that badge's code: the card shows its crest too (#317).
        Optional<BadgeTitles.BadgeTitle> source = badgeTitles.getObject().of(playerId, sport.code(), atoutCode);
        return sport.atout(atoutCode).map(atout -> new BadgeTitles.BadgeTitle(atout.title(), null,
                source.map(BadgeTitles.BadgeTitle::code).orElse(null),
                source.map(BadgeTitles.BadgeTitle::family).orElse(null)));
    }

    private static Optional<SportConfig.Category> fairPlayCategory(SportConfig sport) {
        return sport.ratingCategories().stream()
                .filter(category -> !category.inRadar() && category.code().equals(FAIR_PLAY))
                .findFirst();
    }

    /** Matches are never deleted (ratings reference them); should one be missing, it counts as an old match. */
    private static Instant playedAt(PlayerRating rating, Map<UUID, Instant> playedAt) {
        return playedAt.getOrDefault(rating.getMatchId(), Instant.EPOCH);
    }

    private static PlayerCard.Line line(SportConfig.Category category, CategoryScore score, CategoryScore before) {
        return new PlayerCard.Line(category.code(), category.name(), score.raterCount(), score.value(),
                RatingCalculator.change(score.value(), before.value()));
    }
}
