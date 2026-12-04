package com.packsport.team.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.media.CropArea;
import com.packsport.team.internal.model.CaptainMustHandOverException;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.service.NotCaptainException;
import com.packsport.team.internal.service.NotTeamManagerException;
import com.packsport.team.internal.service.NotTeamMemberException;
import com.packsport.team.internal.service.TeamStatsService;
import com.packsport.team.internal.service.TeamService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

/**
 * A team's page and settings: its stats for its members (US-11); name, colour and crest by its
 * captain and managers; managers, armband and deletion by its captain (US-07, US-10, #175); and a
 * member leaving it. Each change answers the team as the one who made it sees it.
 */
@RestController
class TeamManagementController {

    private final TeamService teamService;
    private final TeamStatsService stats;

    TeamManagementController(TeamService teamService, TeamStatsService stats) {
        this.teamService = teamService;
        this.stats = stats;
    }

    /**
     * A team's page (US-11): record, goals, form, latest matches, top scorers and men of the match,
     * over the matches it played as a side. Members only: 403 otherwise.
     */
    @GetMapping("/api/teams/{id}/stats")
    ResponseEntity<TeamStatsResponse> stats(@CurrentPlayer UUID viewerId, @PathVariable UUID id) {
        return ResponseEntity.of(stats.statsOf(id, viewerId).map(TeamStatsResponse::from));
    }

    /** A captain renames the team and picks its colour (US-07); the tag stays. */
    @PutMapping("/api/teams/{id}")
    ResponseEntity<TeamDetailsResponse> update(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @Valid @RequestBody UpdateTeamRequest request) {
        return details(teamService.update(id, captainId, request.name(), request.color()), captainId);
    }

    /**
     * A captain sets the team's crest (#175): a JPEG, PNG or WebP image of at most 5 MB as the
     * {@code file} part of a multipart form, cropped square around the framed area when the request
     * has {@code cropX}, {@code cropY}, {@code cropWidth} and {@code cropHeight}. Replaces the
     * previous crest. Not an image: 400.
     */
    @PutMapping(value = "/api/teams/{id}/crest", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<TeamDetailsResponse> changeCrest(@CurrentPlayer UUID captainId, @PathVariable UUID id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) Double cropX, @RequestParam(required = false) Double cropY,
            @RequestParam(required = false) Double cropWidth, @RequestParam(required = false) Double cropHeight)
            throws IOException {
        CropArea crop = CropArea.of(cropX, cropY, cropWidth, cropHeight);
        return details(teamService.changeCrest(id, captainId, file.getBytes(), crop), captainId);
    }

    /** A captain takes the crest off (#175). */
    @DeleteMapping("/api/teams/{id}/crest")
    ResponseEntity<TeamDetailsResponse> removeCrest(@CurrentPlayer UUID captainId, @PathVariable UUID id) {
        return details(teamService.removeCrest(id, captainId), captainId);
    }

    /**
     * The captain names a member manager ("responsable"), or makes a manager a member again
     * (US-10). A guest named manager, the captain's own role, CAPTAIN: 400; not the captain: 403.
     */
    @PutMapping("/api/teams/{id}/members/{playerId}/role")
    ResponseEntity<TeamDetailsResponse> changeRole(@CurrentPlayer UUID captainId, @PathVariable UUID id,
            @PathVariable UUID playerId, @Valid @RequestBody ChangeRoleRequest request) {
        if (!teamService.changeRole(id, captainId, playerId, request.role())) {
            return ResponseEntity.notFound().build();
        }
        return details(teamService.findById(id), captainId);
    }

    /**
     * The captain hands the armband over to another member (US-10), who becomes captain; the former
     * captain stays as a manager. A guest: 400; not the captain: 403; not in the team: 404.
     */
    @PutMapping("/api/teams/{id}/captain")
    ResponseEntity<TeamDetailsResponse> handOver(@CurrentPlayer UUID captainId, @PathVariable UUID id,
            @Valid @RequestBody HandOverRequest request) {
        if (!teamService.handOver(id, captainId, request.playerId())) {
            return ResponseEntity.notFound().build();
        }
        return details(teamService.findById(id), captainId);
    }

    /**
     * The captain deletes the team (US-07): played matches stay, without the team; its members,
     * invitations, invitation link and challenges go.
     */
    @DeleteMapping("/api/teams/{id}")
    ResponseEntity<Void> delete(@CurrentPlayer UUID captainId, @PathVariable UUID id) {
        return teamService.delete(id, captainId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** The player leaves the team (US-10). The captain: 409, they hand the armband over first. */
    @DeleteMapping("/api/me/teams/{id}")
    ResponseEntity<Void> leave(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return teamService.leave(id, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    private ResponseEntity<TeamDetailsResponse> details(Optional<Team> team, UUID viewerId) {
        return ResponseEntity.of(team.map(found -> TeamDetailsResponse.from(teamService.details(found, viewerId),
                viewerId)));
    }

    @ExceptionHandler({NotCaptainException.class, NotTeamManagerException.class, NotTeamMemberException.class})
    ProblemDetail handleForbidden(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(CaptainMustHandOverException.class)
    ProblemDetail handleLastCaptain(CaptainMustHandOverException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** Invalid or taken name, a guest named captain or manager. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
