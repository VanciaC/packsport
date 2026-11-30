package com.packsport.sport.internal.web;

import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * The configuration of each active sport (spec §7.11): formats, rating categories, stats.
 * The apps build their screens from it (rating form, card, radar) instead of hard-coding
 * football, so adding a sport needs no app release.
 */
@RestController
@RequestMapping("/api/sports")
class SportController {

    private final SportCatalog sports;

    SportController(SportCatalog sports) {
        this.sports = sports;
    }

    /** Active sports, by name. */
    @GetMapping
    List<SportConfig> list() {
        return sports.findAllActive();
    }

    /** One active sport, e.g. FOOTBALL; 404 if unknown or deactivated. */
    @GetMapping("/{code}")
    ResponseEntity<SportConfig> get(@PathVariable String code) {
        return ResponseEntity.of(sports.findActive(code));
    }
}
