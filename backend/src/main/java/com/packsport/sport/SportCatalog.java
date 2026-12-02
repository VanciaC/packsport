package com.packsport.sport;

import com.packsport.sport.internal.model.RatingCategory;
import com.packsport.sport.internal.model.Sport;
import com.packsport.sport.internal.model.SportAtout;
import com.packsport.sport.internal.model.SportPosition;
import com.packsport.sport.internal.model.StatDefinition;
import com.packsport.sport.internal.repository.RatingCategoryRepository;
import com.packsport.sport.internal.repository.SportAtoutRepository;
import com.packsport.sport.internal.repository.SportPositionRepository;
import com.packsport.sport.internal.repository.SportRepository;
import com.packsport.sport.internal.repository.StatDefinitionRepository;
import com.packsport.sport.internal.repository.TeamRatingCategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Public entry point of the sport module: other modules get a sport's
 * configuration and scoring rules from here, never from the internal package.
 */
@Service
@Transactional(readOnly = true)
public class SportCatalog {

    private final Map<String, SportRules> rulesBySportCode;
    private final SportRepository sports;
    private final RatingCategoryRepository ratingCategories;
    private final StatDefinitionRepository statDefinitions;
    private final SportPositionRepository positions;
    private final SportAtoutRepository atouts;
    private final TeamRatingCategoryRepository teamCategories;

    public SportCatalog(
            List<SportRules> rules,
            SportRepository sports,
            RatingCategoryRepository ratingCategories,
            StatDefinitionRepository statDefinitions,
            SportPositionRepository positions,
            SportAtoutRepository atouts,
            TeamRatingCategoryRepository teamCategories) {
        // toMap throws at startup if two implementations claim the same sport code.
        this.rulesBySportCode = rules.stream()
                .collect(Collectors.toUnmodifiableMap(SportRules::sportCode, Function.identity()));
        this.sports = sports;
        this.ratingCategories = ratingCategories;
        this.statDefinitions = statDefinitions;
        this.positions = positions;
        this.atouts = atouts;
        this.teamCategories = teamCategories;
    }

    /**
     * @throws UnknownSportException if no rules exist for this sport code
     */
    public SportRules rulesFor(String sportCode) {
        SportRules rules = rulesBySportCode.get(sportCode);
        if (rules == null) {
            throw new UnknownSportException(sportCode);
        }
        return rules;
    }

    /** Configuration of an active sport, with its active categories, stats, positions and atouts in display order. */
    public Optional<SportConfig> findActive(String sportCode) {
        return sports.findByCodeAndActiveTrue(sportCode).map(this::toConfig);
    }

    public List<SportConfig> findAllActive() {
        return sports.findByActiveTrueOrderByName().stream().map(this::toConfig).toList();
    }

    private SportConfig toConfig(Sport sport) {
        List<SportConfig.Category> categories = ratingCategories
                .findBySportAndActiveTrueOrderByDisplayOrder(sport).stream()
                .map(SportCatalog::toCategory)
                .toList();
        List<SportConfig.Stat> stats = statDefinitions
                .findBySportAndActiveTrueOrderByDisplayOrder(sport).stream()
                .map(SportCatalog::toStat)
                .toList();
        List<SportConfig.Position> sportPositions = positions
                .findBySportAndActiveTrueOrderByDisplayOrder(sport).stream()
                .map(SportCatalog::toPosition)
                .toList();
        List<SportConfig.Atout> sportAtouts = atouts
                .findBySportAndActiveTrueOrderByDisplayOrder(sport).stream()
                .map(SportCatalog::toAtout)
                .toList();
        return new SportConfig(sport.getCode(), sport.getName(), sport.getPlayersPerSide(),
                sport.getMaxSubstitutes(), sport.getFormats(), sport.getSeasonStartMonth(), categories, stats,
                sportPositions, sportAtouts, teamCategories.findBySportAndActiveTrueOrderByDisplayOrder(sport).stream()
                        .map(category -> new SportConfig.TeamCategory(category.getCode(), category.getName()))
                        .toList());
    }

    private static SportConfig.Category toCategory(RatingCategory category) {
        return new SportConfig.Category(category.getCode(), category.getName(), category.isInRadar());
    }

    private static SportConfig.Stat toStat(StatDefinition stat) {
        return new SportConfig.Stat(stat.getCode(), stat.getName());
    }

    private static SportConfig.Atout toAtout(SportAtout atout) {
        return new SportConfig.Atout(atout.getCode(), atout.getTitle(), atout.getPositionCode(), atout.isStarter());
    }

    private static SportConfig.Position toPosition(SportPosition position) {
        return new SportConfig.Position(position.getCode(), position.getName());
    }
}
