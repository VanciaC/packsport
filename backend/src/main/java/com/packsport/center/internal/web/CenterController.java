package com.packsport.center.internal.web;

import com.packsport.center.internal.service.CenterSearch;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The centers a match can be played at (#89). For signed-in players, like the rest of the API. */
@RestController
@RequestMapping("/api/centers")
class CenterController {

    private final CenterSearch search;

    CenterController(CenterSearch search) {
        this.search = search;
    }

    /** Up to 20 active centers matching every word of the query; none under 2 characters. */
    @GetMapping
    List<CenterResponse> search(@RequestParam(defaultValue = "") String query) {
        return search.search(query).stream().map(CenterResponse::of).toList();
    }
}
