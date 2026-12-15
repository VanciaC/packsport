package com.packsport.cosmetic.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.cosmetic.internal.service.CardRewardService;
import com.packsport.cosmetic.internal.service.CardRewardView;
import com.packsport.cosmetic.internal.service.InvalidCardLookException;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
     * @param kind    BACKGROUND, FRAME or ACCENT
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

    record CardLookRequest(@NotBlank String background, @NotBlank String frame, @NotBlank String accent) {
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

    /** {@code {"background": "NET", "frame": "GOLD", "accent": "CLASSIC"}}: pieces you unlocked. */
    @PutMapping("/api/me/card-look/{sportCode}")
    ResponseEntity<Void> changeLook(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @Valid @RequestBody CardLookRequest request) {
        rewards.changeLook(playerId, sportCode,
                new CardLook(request.background(), request.frame(), request.accent()));
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler({UnknownSportException.class, InvalidCardLookException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
