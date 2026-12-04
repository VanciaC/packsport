package com.packsport.match;

/**
 * How a team looks on a match (US-07, #175): its crest and colour, shown next to the side it
 * played as.
 *
 * @param crestUrl relative to the API; null without a crest
 * @param color    the colour code ("BLUE"...); null without a colour
 */
public record TeamLook(String crestUrl, String color) {
}
