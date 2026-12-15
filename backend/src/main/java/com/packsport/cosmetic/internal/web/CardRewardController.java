package com.packsport.cosmetic.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.cosmetic.internal.service.CardRewardService;
import com.packsport.cosmetic.internal.service.CardRewardView;
import com.packsport.cosmetic.internal.service.InvalidCardLookException;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.CardLooks.CardSettings;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** US-62 (#300): the rewards that customise your card, and the look you picked among them. */
@RestController
class CardRewardController {

    private final CardRewardService rewards;

    CardRewardController(CardRewardService rewards) {
        this.rewards = rewards;
    }

    /**
     * @param kind    BACKGROUND, FRAME, ACCENT, AURA, RATING_SHAPE or RATING_STYLE
     * @param code    unique within its kind; CLASSIC for the piece every card starts with
     * @param goal    what it takes; a secret badge is not named until unlocked
     * @param measure how far you are, up to {@code target}: 3 badges of a family out of 5
     * @param isNew   unlocked since you last looked at your rewards
     */
    record CardRewardResponse(String kind, String code, String title, String goal, boolean unlocked, int measure,
            int target, boolean isNew) {

        static CardRewardResponse from(CardRewardView view) {
            return new CardRewardResponse(view.reward().kind().name(), view.reward().code(), view.reward().title(),
                    view.goal(), view.unlocked(), view.measure(), view.target(), view.isNew());
        }
    }

    record MyCardRewardsResponse(CardLook look, List<CardRewardResponse> rewards) {
    }

    /** What is left out goes back to its default: an app from before #317 sends only the first three. */
    record CardLookRequest(@NotBlank String background, @NotBlank String frame, @NotBlank String accent,
            String aura, String ratingShape, String ratingStyle, @Valid CardSettingsRequest settings) {

        CardLook toLook() {
            return new CardLook(background, frame, accent, orDefault(aura, CardLook.DEFAULT),
                    orDefault(ratingShape, CardLook.DEFAULT), orDefault(ratingStyle, CardLook.DEFAULT),
                    settings == null ? CardSettings.CLASSIC : settings.toSettings());
        }
    }

    /**
     * @param opacity     how strong the background is, in percent
     * @param shirtNumber for the frame "Le Numéro 10"
     * @param teamColour1 for the aura "Couleurs de l'équipe", as {@code #RRGGBB}
     */
    record CardSettingsRequest(@Min(10) @Max(100) Integer opacity, Boolean veil, Boolean crest, Boolean animated,
            @Min(1) @Max(99) Integer shirtNumber, @Pattern(regexp = COLOUR) String teamColour1,
            @Pattern(regexp = COLOUR) String teamColour2) {

        private static final String COLOUR = "#[0-9A-Fa-f]{6}";

        CardSettings toSettings() {
            CardSettings start = CardSettings.CLASSIC;
            return new CardSettings(orDefault(opacity, start.opacity()), orDefault(veil, start.veil()),
                    orDefault(crest, start.crest()), orDefault(animated, start.animated()),
                    orDefault(shirtNumber, start.shirtNumber()), orDefault(teamColour1, start.teamColour1()),
                    orDefault(teamColour2, start.teamColour2()));
        }
    }

    private static <T> T orDefault(T value, T start) {
        return value == null ? start : value;
    }

    /** From the badges as last read: read {@code GET /api/me/badges} first to count the latest match. */
    @GetMapping("/api/me/card-rewards")
    MyCardRewardsResponse mine(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        List<CardRewardResponse> views = rewards.rewardsOf(playerId, sportCode, Instant.now()).stream()
                .map(CardRewardResponse::from)
                .toList();
        return new MyCardRewardsResponse(rewards.lookOf(playerId, sportCode), views);
    }

    /** You looked at your rewards: the new ones are no longer news. */
    @PutMapping("/api/me/card-rewards/seen")
    ResponseEntity<Void> seen(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        rewards.markSeen(playerId, sportCode, Instant.now());
        return ResponseEntity.noContent().build();
    }

    /**
     * {@code {"background": "NET", "frame": "GOLD", "accent": "CLASSIC", "aura": "FRAME"}}: pieces you
     * unlocked, and the settings of the card (#317).
     */
    @PutMapping("/api/me/card-look/{sportCode}")
    ResponseEntity<Void> changeLook(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @Valid @RequestBody CardLookRequest request) {
        rewards.changeLook(playerId, sportCode, request.toLook());
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler({UnknownSportException.class, InvalidCardLookException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
