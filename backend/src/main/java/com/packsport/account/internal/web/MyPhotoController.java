package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.media.CropArea;
import com.packsport.player.PlayerDirectory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

/**
 * The logged-in player's profile photo (US-03, #92). Here rather than in the player module:
 * {@link CurrentPlayer} belongs to the account module, which already depends on the player module.
 */
@RestController
class MyPhotoController {

    private final PlayerDirectory players;

    MyPhotoController(PlayerDirectory players) {
        this.players = players;
    }

    /**
     * Sends a JPEG, PNG or WebP photo of at most 5 MB as the {@code file} part of a multipart
     * form. It replaces the previous photo, cropped square: around the area the player framed
     * when the request has {@code cropX}, {@code cropY}, {@code cropWidth} and {@code cropHeight}
     * (fractions of the upright picture, from its top left corner), else around its center.
     * Spring reads them from the query string or from form fields alike; the OpenAPI document
     * lists them in the query, where the app sends them.
     */
    @PutMapping(value = "/api/me/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<PhotoResponse> changeMyPhoto(@CurrentPlayer UUID playerId, @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) Double cropX, @RequestParam(required = false) Double cropY,
            @RequestParam(required = false) Double cropWidth, @RequestParam(required = false) Double cropHeight)
            throws IOException {
        CropArea crop = CropArea.of(cropX, cropY, cropWidth, cropHeight);
        return ResponseEntity.of(players.changePhoto(playerId, file.getBytes(), crop).map(PhotoResponse::new));
    }

    @DeleteMapping("/api/me/photo")
    ResponseEntity<Void> removeMyPhoto(@CurrentPlayer UUID playerId) {
        return players.removePhoto(playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** @param photoUrl relative to the API: {@code /api/images/{id}} */
    record PhotoResponse(String photoUrl) {
    }
}
