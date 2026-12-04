package com.packsport.rating;

import com.packsport.rating.internal.service.ManOfTheMatchService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Public entry point of the rating module for the men of the match (US-25): the team module shows
 * a team's men of the match on its page (US-11).
 */
@Service
@Transactional(readOnly = true)
public class ManOfTheMatchDirectory {

    private final ManOfTheMatchService manOfTheMatch;

    public ManOfTheMatchDirectory(ManOfTheMatchService manOfTheMatch) {
        this.manOfTheMatch = manOfTheMatch;
    }

    /** The most voted players of each match, all of them on a tie, by match id; matches without votes left out. */
    public Map<UUID, List<UUID>> winnersOf(Collection<UUID> matchIds) {
        return manOfTheMatch.winnersOf(matchIds);
    }
}
