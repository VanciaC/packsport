package com.packsport.cosmetic.internal.model;

import com.packsport.cosmetic.internal.model.Condition.Always;
import com.packsport.cosmetic.internal.model.Condition.BadgeAt;
import com.packsport.cosmetic.internal.model.Condition.Both;
import com.packsport.cosmetic.internal.model.Condition.Either;
import com.packsport.cosmetic.internal.model.Condition.FamilySet;
import com.packsport.cosmetic.internal.model.Condition.FirstAt;
import com.packsport.cosmetic.internal.model.Condition.OneBadge;
import com.packsport.cosmetic.internal.model.Condition.SeveralAt;
import com.packsport.cosmetic.internal.model.Condition.WholeFamily;
import com.packsport.player.CardLooks.CardLook;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;

/**
 * A piece of a card's look (#300). The catalogue is code, like the badges'; how each piece is
 * drawn is the app's business, found by its kind and code.
 *
 * @param code  stable, stored with what the players unlocked and picked: never renamed; unique
 *              within its kind
 * @param title what the player reads, in French
 */
public record CardReward(RewardKind kind, String code, String title, Condition condition) {

    /** The four mythic sets (#317): a frame, a background and an aura, by either of two feats. */
    private static final Condition SUPERNOVA = eitherFeat("LIVING_LEGEND", "IN_THE_SECRET");
    private static final Condition NUMBER_TEN = eitherFeat("THOUSAND_GOALS", "UNTOUCHABLE");
    private static final Condition TIMELESS = eitherFeat("IMMORTAL", "TWO_YEARS");
    private static final Condition UNBEATEN = eitherFeat("INVINCIBLE", "BROTHERS");

    /**
     * In the order the screen shows them, the default piece of each kind first. The pieces of #300
     * keep their code and what they take, so nobody loses one (#317).
     */
    public static final List<CardReward> CATALOGUE = Stream.of(backgrounds(), frames(), accents(), auras(),
            ratingShapes(), ratingStyles(), ratingNumbers()).flatMap(List::stream).toList();

    private static List<CardReward> backgrounds() {
        return of(RewardKind.BACKGROUND, pieces -> pieces
                .add(CardLook.DEFAULT, "Fond classique", new Always())
                .add("PITCH", "Terrain", new OneBadge("FIRST_MATCH", false))
                .add("NET", "Filet", new OneBadge("FIRST_GOAL", false))
                .add("FLOODLIGHTS", "Projecteurs", new OneBadge("NIGHT_OWL", false))
                .add("JERSEY", "Maillot", new OneBadge("CLUB_LIFE", false))
                .add("CHECKERS", "Damier", new OneBadge("NIL_NIL", true))
                .add("CONFETTI", "Confettis", new OneBadge("MAN_OF_THE_MATCH", false))
                .add("AURORA", "Aurore", new FirstAt(Metal.LEGEND))
                .add("STANDS", "Le Kop", new BadgeAt("TERROR", Metal.GOLD))
                .add("ALBUM", "Album d’époque", new BadgeAt("MATCHES", Metal.DIAMOND))
                .add("TOP_CORNER", "Pleine lucarne", new BadgeAt("GOALS", Metal.LEGEND))
                .add("NIGHT_PITCH", "Pelouse de nuit", new BadgeAt("MATCHES", Metal.LEGEND))
                .add("LEGEND_SKY", "Ciel de légendes", new WholeFamily())
                .add("STAR_BIRTH", "Naissance d’une étoile", SUPERNOVA)
                .add("GRAND_FINAL", "La Grande Finale", NUMBER_TEN)
                .add("ETERNAL_SHIRTS", "Les maillots éternels", TIMELESS)
                .add("CHAMPIONS_TUNNEL", "L’entrée des champions", UNBEATEN));
    }

    private static List<CardReward> frames() {
        return of(RewardKind.FRAME, pieces -> pieces
                // #325: plain on purpose; the card everyone had before is the first one to unlock.
                .add(CardLook.DEFAULT, "La Basique", new Always())
                .add("ORIGINAL", "La Classique", new OneBadge("FIRST_MATCH", false))
                .add("BRONZE", "Bronze", new FirstAt(Metal.BRONZE))
                .add("SILVER", "Argent", new FirstAt(Metal.SILVER))
                .add("GOLD", "Or", new FirstAt(Metal.GOLD))
                .add("PLATINUM", "Platine", new FirstAt(Metal.PLATINUM))
                .add("DIAMOND", "Diamant", new FirstAt(Metal.DIAMOND))
                .add("LEGEND", "Légende", new FirstAt(Metal.LEGEND))
                .add("VINTAGE", "Gloire d’antan",
                        new Both(new OneBadge("VETERAN", false), new BadgeAt("MATCHES", Metal.DIAMOND)))
                .add("TROPHY", "Le Sacre", legendsOr(Family.RECOGNITION, "MAN_OF_THE_MATCH"))
                .add("BLAZE", "Le Brasier", legendsOr(Family.PERFORMANCE, "WIN_STREAK"))
                .add("HIVE", "Le Collectif", legendsOr(Family.COLLECTIVE, "RIGHT_HAND"))
                .add("MATCH_NIGHT", "Soir de match", legendsOr(Family.REGULARITY, "MATCHES"))
                .add("TOP_CORNER", "Pleine lucarne", new BadgeAt("GOALS", Metal.LEGEND))
                .add("FLIGHT", "L’Envol", legendsOr(Family.PROGRESSION, "PROGRESS"))
                .add("WALL", "La Muraille", new BadgeAt("GREAT_WALL", Metal.LEGEND))
                .add("SUPERNOVA", "Supernova", SUPERNOVA)
                .add("NUMBER_TEN", "Le Numéro 10", NUMBER_TEN)
                .add("TIMELESS", "Hors du temps", TIMELESS)
                .add("UNBEATEN", "L’Invincible", UNBEATEN));
    }

    private static List<CardReward> accents() {
        return of(RewardKind.ACCENT, pieces -> pieces
                .add(CardLook.DEFAULT, "D’origine", new Always())
                .add("YELLOW", "Plein soleil", new Always())
                .add("RED", "Carton rouge", new Always())
                .add("SKY", "Bleu ciel", new Always())
                .add("CHALK", "Craie", new Always())
                .add("GREEN", "Pelouse", new FamilySet(Family.PROGRESSION, 5))
                .add("BLUE", "Bleu nuit", new FamilySet(Family.REGULARITY, 5))
                .add("ORANGE", "Fumigène", new FamilySet(Family.PERFORMANCE, 5))
                .add("VIOLET", "Violet royal", new FamilySet(Family.RECOGNITION, 5))
                .add("TEAL", "Lagon", new FamilySet(Family.COLLECTIVE, 5))
                .add("PINK", "Maillot rose", new FamilySet(Family.SECRET, 3))
                .add("BRONZE", "Bronze", new FirstAt(Metal.BRONZE))
                .add("GOLD", "Or", new FirstAt(Metal.GOLD)));
    }

    private static List<CardReward> auras() {
        return of(RewardKind.AURA, pieces -> pieces
                .add(CardLook.DEFAULT, "Sans aura", new Always())
                .add("FRAME", "Assortie au cadre", new Always())
                .add("BACKGROUND", "Assortie au fond", new Always())
                .add("SPOTLIGHTS", "Plein feu", new Always())
                .add("TEAM", "Couleurs de l’équipe", new BadgeAt("LOCKER_ROOM", Metal.GOLD))
                .add("DERBY", "Rage du derby", new SeveralAt(3, Metal.LEGEND, Family.PERFORMANCE))
                .add("SACRED_GRASS", "Pelouse sacrée", new SeveralAt(3, Metal.LEGEND, Family.PROGRESSION))
                .add("COUNTER", "Contre-attaque", new SeveralAt(3, Metal.LEGEND, Family.COLLECTIVE))
                .add("COLD_BLOOD", "Sang-froid", new SeveralAt(10, Metal.DIAMOND, null))
                .add("BIG_NIGHT", "Grand soir", new BadgeAt("NIGHT_CREATURE", Metal.LEGEND))
                .add("STOPPAGE_TIME", "Temps additionnel", new SeveralAt(3, Metal.LEGEND, Family.RECOGNITION))
                .add("CROWNING", "Or du sacre", new SeveralAt(10, Metal.GOLD, null))
                .add("SHINY", "Vignette brillante", new SeveralAt(10, Metal.LEGEND, null))
                .add("SUPERNOVA", "Souffle de Supernova", SUPERNOVA)
                .add("NUMBER_TEN", "Génie du 10", NUMBER_TEN)
                .add("TIMELESS", "Légende éternelle", TIMELESS)
                .add("UNBEATEN", "Éclat invaincu", UNBEATEN));
    }

    private static List<CardReward> ratingShapes() {
        return of(RewardKind.RATING_SHAPE, pieces -> pieces
                .add(CardLook.DEFAULT, "Plaque", new Always())
                .add("SHIELD", "Blason", new Always())
                .add("HEXAGON", "Hexagone", new Always())
                .add("MEDAL", "Médaille", new Always())
                .add("NONE", "Sans plaque", new Always()));
    }

    private static List<CardReward> ratingStyles() {
        return of(RewardKind.RATING_STYLE, pieces -> pieces
                .add(CardLook.DEFAULT, "Assorti à la carte", new Always())
                .add("PLAIN", "Plein", new Always())
                .add("NIGHT", "Nuit", new Always())
                .add("GLASS", "Verre", new Always())
                .add("HOLOGRAPHIC", "Holographique", new FirstAt(Metal.MYTHIC))
                .add("FEAT_NIGHT", "Nuit d’exploit", new FirstAt(Metal.MYTHIC)));
    }

    /** The number of the overall rating (#336), from the first one within reach to the hardest. */
    private static List<CardReward> ratingNumbers() {
        return of(RewardKind.RATING_NUMBER, pieces -> pieces
                .add(CardLook.DEFAULT, "Classique", new Always())
                .add("TWO_TONE", "Bicolore", new BadgeAt("MATCHES", Metal.BRONZE))
                .add("FLOCKED", "Floqué", new BadgeAt("GOALS", Metal.SILVER))
                .add("RELIEF", "Relief", new SeveralAt(3, Metal.GOLD, null))
                .add("METAL", "Métal du cadre", new SeveralAt(5, Metal.PLATINUM, null)));
    }

    private static Condition eitherFeat(String feat, String other) {
        return new Either(new OneBadge(feat, false), new OneBadge(other, false));
    }

    /** Two legends in a family, or the record this badge keeps. */
    private static Condition legendsOr(Family family, String record) {
        return new Either(new SeveralAt(2, Metal.LEGEND, family), new BadgeAt(record, Metal.LEGEND));
    }

    public static Optional<CardReward> find(RewardKind kind, String code) {
        return CATALOGUE.stream().filter(reward -> reward.kind == kind && reward.code.equals(code)).findFirst();
    }

    /** The piece every card starts with. */
    public boolean isDefault() {
        return code.equals(CardLook.DEFAULT);
    }

    /** Everyone has it: neither stored nor ever new. The defaults, and the pieces that are free. */
    public boolean isFree() {
        return condition instanceof Always;
    }

    private static List<CardReward> of(RewardKind kind, UnaryOperator<Pieces> fill) {
        return fill.apply(new Pieces(kind, new ArrayList<>())).rewards();
    }

    /** The pieces of one kind, added one after the other. */
    private record Pieces(RewardKind kind, List<CardReward> rewards) {

        Pieces add(String code, String title, Condition condition) {
            rewards.add(new CardReward(kind, code, title, condition));
            return this;
        }
    }
}
