package com.packsport.badge.internal.service;

import com.packsport.badge.internal.model.BadgeUnit;
import com.packsport.badge.internal.service.rule.BadgeRule;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * What the app says when a badge is unlocked (#315): why the player has it ("Tu as marqué 100
 * buts.") and a comment written for that badge and that level. Kept here rather than in the app, so
 * the words of a secret badge leave the server only once it is unlocked. They suit a man or a woman,
 * like the titles; every badge of the catalogue has its own, one comment per level (tested).
 */
public final class UnlockWords {

    /** @param reason what the player did, {@code %s} standing for the threshold of the level reached */
    private record Words(String reason, List<String> comments) {
    }

    private static final Map<String, Words> WORDS = new HashMap<>();

    private UnlockWords() {
    }

    /** "Tu as marqué 100 buts.", for a level reached, 1 or more. */
    public static String reason(BadgeRule rule, int level) {
        return WORDS.get(rule.code()).reason().formatted(amount(rule.unit(), rule.thresholds().get(level - 1)));
    }

    /** The app's comment on that badge at that level. */
    public static String comment(BadgeRule rule, int level) {
        return WORDS.get(rule.code()).comments().get(level - 1);
    }

    static Set<String> codes() {
        return Set.copyOf(WORDS.keySet());
    }

    static int comments(String code) {
        return WORDS.get(code).comments().size();
    }

    private static String amount(BadgeUnit unit, int threshold) {
        return unit == BadgeUnit.COUNT ? String.valueOf(threshold) : (threshold / 10) + "," + (threshold % 10);
    }

    private static void say(String code, String reason, String... comments) {
        if (WORDS.put(code, new Words(reason, List.of(comments))) != null) {
            throw new IllegalStateException("Two texts for the badge " + code);
        }
    }

    static {
        // Progression
        say("PROGRESS", "Ta note globale a pris %s entre tes 3 premiers et tes 3 derniers matchs notés.",
                "Ça frémit. Les autres commencent à le voir.",
                "Un point entier. Ce n’est plus un coup de chance, c’est du travail.",
                "Les témoins de tes débuts vont devoir revoir leur copie.",
                "Deux points ! On vérifie que c’est bien la même personne sur le terrain.",
                "Trois points de mieux. Ton ancien toi ne verrait pas le ballon.",
                "Quatre points. On ne parle plus de progrès, on parle de métamorphose.");
        say("PEAK", "Tu tournes à %s de moyenne sur tes 3 derniers matchs notés.",
                "Du solide. On sait qu’on peut compter sur toi.",
                "Au-dessus du lot, et ça commence à se savoir.",
                "Sept de moyenne : quand tu joues, l’équipe respire mieux.",
                "Les adversaires demandent qui te marque. Personne ne lève la main.",
                "Huit de moyenne. À ce niveau, on vient te voir jouer.",
                "Il n’y a presque plus rien au-dessus. Profite de la vue.");
        say("COOL_HEAD", "Tu as fait %s auto-évaluations.",
                "Se regarder en face, déjà, ce n’est pas donné à tout le monde.",
                "Dix fois devant le miroir, et toujours le courage d’y retourner.",
                "Tu te connais mieux que ton propre défenseur.",
                "Quarante bilans à froid. Le vestiaire crie, toi tu analyses.",
                "Tu pourrais animer la causerie d’avant-match.",
                "Cent cinquante auto-évaluations. Une lucidité de grand sage.");
        say("ON_THE_RISE", "Ta note a monté 3 matchs notés de suite.",
                "Trois marches d’affilée. Ne regarde pas en bas, continue.");
        say("PERSONAL_BEST", "Tu as battu ta meilleure note de match.",
                "Le seul adversaire que tu avais encore à battre, c’était toi.");
        say("BOUNCE_BACK", "Tu as pris au moins 1 point d’un match noté au suivant.",
                "Tout le monde connaît un jour sans. Peu répondent comme ça.");
        say("HARD_WORK", "Tu as gagné au moins 1 point dans une catégorie.",
                "Les heures de travail ne se voient pas. Le résultat, si.");
        say("WEAK_SPOT", "Tu as pris au moins 0,5 dans ce qui était ta catégorie la plus faible.",
                "Le point faible que tout le monde visait n’existe plus. Désolé pour eux.");
        say("ALL_ROUND", "Tu as progressé dans toutes les catégories.",
                "Partout à la fois. Il n’y a plus un côté par où t’attaquer.");
        say("STEADY", "5 matchs notés de suite à moins de 0,5 d’écart.",
                "On peut régler sa montre sur toi. Tous les coachs en rêvent.");
        say("SELF_AWARE", "Tu as fait 3 auto-évaluations.",
                "Se noter sans tricher : l’exercice le plus dur du foot.");
        say("LUCID", "Ton auto-évaluation est plus proche de l’avis des autres que la première.",
                "Tu te vois enfin comme les autres te voient. Ça évite bien des débats au bar.");

        say("UNTOUCHABLE", "Tu as tenu 9 de moyenne sur 10 matchs notés de suite.",
                "Dix matchs, neuf de moyenne. Là-haut, il n’y a plus que toi et les projecteurs.");

        // Regularity
        say("MATCHES", "Tu as joué %s matchs.",
                "Dix matchs : les courbatures ne te font plus peur.",
                "On te garde une place dans la composition, sans même demander.",
                "Cinquante. Tes crampons connaissent le chemin tout seuls.",
                "Cent matchs ! Le club des cent t’ouvre ses portes.",
                "Deux cents. Le synthétique porte l’empreinte de tes semelles.",
                "Cinq cents matchs. Il y a des pros qui n’y arrivent jamais.");
        say("WEEK_STREAK", "Tu as joué %s semaines d’affilée.",
                "Six semaines sans excuse. Même pas la pluie.",
                "Deux mois d’affilée. Ton canapé s’inquiète.",
                "Un trimestre complet sur le terrain. Le sérieux incarné.",
                "Seize semaines. Les autres ont des blessures, toi tu as un agenda.",
                "La moitié de l’année sans rater une semaine. Qui fait ça ?",
                "Un an. Toutes les semaines. Sans exception. Respect éternel.");
        say("NIGHT_CREATURE", "Tu as joué %s matchs à partir de 21 h.",
                "Quand les autres se couchent, toi tu enfiles tes crampons.",
                "Les projecteurs commencent à te reconnaître.",
                "Vingt-cinq nocturnes. Le café du lendemain, c’est pour toi.",
                "Cinquante soirs. Tu vois mieux sous les spots qu’en plein soleil.",
                "Cent matchs de nuit. Les chouettes t’envoient des invitations.",
                "Deux cents nuits. L’obscurité t’appartient.");
        say("SUNDAY", "Tu as joué %s matchs le dimanche.",
                "La grasse matinée peut attendre.",
                "Dix dimanches. Le repas de famille commence sans toi.",
                "Le dimanche, c’est sacré. Le foot aussi.",
                "Cinquante dimanches : presque une année entière de pèlerinage.",
                "Cent dimanches. Les cloches sont jalouses de ta ponctualité.",
                "Deux cents dimanches. Ce jour devrait porter ton nom.");
        say("NOMAD", "Tu as joué dans %s centres différents.",
                "Cinq terrains, cinq rebonds différents, aucun problème.",
                "Tu sais déjà où sont les vestiaires, partout où tu vas.",
                "Douze centres. Tu pourrais écrire le guide.",
                "Vingt terrains au compteur. Ta carte de fidélité n’a plus de place.",
                "Trente centres. Chez toi, c’est partout où il y a deux buts.",
                "Cinquante centres. La carte de France tient dans ton sac.");
        say("FIRST_MATCH", "Tu as joué ton premier match validé.",
                "Toutes les légendes ont commencé par là. À toi d’écrire la suite.");
        say("DOUBLE_WEEK", "Tu as joué 2 matchs dans la même semaine.",
                "Un match, c’est bien. Deux, c’est de la gourmandise.");
        say("LOYAL", "Tu as joué 4 semaines d’affilée.",
                "Un mois sans faux bond. L’organisateur t’aime déjà.");
        say("WEEKEND", "Tu as joué 10 matchs le samedi ou le dimanche.",
                "Certains se reposent le week-end. Drôle d’idée.");
        say("HOME_GROUND", "Tu as joué 10 matchs dans le même centre.",
                "L’accueil connaît ton prénom, et le terrain tes appuis.");
        say("GLOBE_TROTTER", "Tu as joué dans 3 centres différents.",
                "Le bon foot n’a pas d’adresse fixe.");
        say("TRAVELLER", "Tu as joué dans 10 centres différents.",
                "Dix terrains différents. Ton GPS mérite un badge aussi.");
        say("EARLY_BIRD", "Tu as joué un match commencé avant 10 h.",
                "Un match avant 10 h ! Le ballon dormait encore.");
        say("NIGHT_OWL", "Tu as joué un match commencé à 22 h ou plus tard.",
                "À cette heure-là, il ne reste que les vrais.");
        say("VETERAN", "Un an après ton premier match, tu joues toujours.",
                "Une année entière sur les terrains, et l’envie est intacte.");

        say("IMMORTAL", "Tu as joué 1 000 matchs.",
                "Mille matchs. Les terrains s’usent, les ballons crèvent, toi tu restes.");
        say("TWO_YEARS", "Tu as joué 104 semaines d’affilée.",
                "Deux ans sans une semaine blanche. Même le calendrier a demandé une pause.");

        // Performance
        say("GOALS", "Tu as marqué %s buts.",
                "Dix fois au fond. Les gardiens retiennent ton visage.",
                "Vingt-cinq buts. Le but n’a pas bougé, toi si.",
                "Cinquante ! Les filets demandent une pause.",
                "Cent buts. Trois chiffres, un seul instinct.",
                "Deux cents buts. Les défenses se réunissent la veille.",
                "Cinq cents buts. Il n’y a plus de mots, il n’y a que des filets qui tremblent.");
        say("ASSISTS", "Tu as fait %s passes décisives.",
                "Dix cadeaux. Les buteurs te doivent un verre.",
                "Vingt-cinq caviars, servis à la bonne température.",
                "Cinquante passes décisives. Tu vois des espaces que personne ne voit.",
                "Cent ! La moitié des buteurs du coin vivent grâce à toi.",
                "Deux cents offrandes. Un vrai chef de salle étoilé.",
                "Cinq cents passes décisives. L’orchestre joue, et c’est toi qui écris la musique.");
        say("WINS", "Tu as gagné %s matchs.",
                "Cinq victoires. Le goût est bon, hein ?",
                "Dix victoires. On commence à te vouloir dans son équipe.",
                "Vingt-cinq fois du bon côté du score.",
                "Cinquante victoires. Choisir ton équipe, c’est choisir son camp.",
                "Cent victoires. L’habitude, pas la chance.",
                "Deux cent cinquante victoires. Perdre, tu sais encore comment on fait ?");
        say("WIN_STREAK", "Tu as gagné %s matchs d’affilée.",
                "Trois de suite. La machine chauffe.",
                "Cinq de suite. Personne ne veut être le prochain.",
                "Sept sur sept. On ne change pas une équipe qui te compte.",
                "Dix d’affilée. Les adversaires viennent avec un plan, et repartent sans.",
                "Quinze victoires de suite. Ça devient gênant pour eux.",
                "Vingt d’affilée. L’invincibilité a désormais un visage : le tien.");
        say("FORTRESS", "%s matchs de suite sans perdre.",
                "Cinq sans défaite. Les fondations sont posées.",
                "Huit. Les murs montent.",
                "Douze matchs debout. On t’attaque, on rebondit.",
                "Seize. Les assaillants campent dehors et commencent à avoir froid.",
                "Vingt matchs sans plier. Le siège est levé, faute de volontaires.",
                "Trente matchs sans défaite. Aucune armée ne prendra ce château.");
        say("GREAT_WALL", "Ton équipe n’a pris aucun but dans %s matchs.",
                "Deux fois zéro. Rien ne passe.",
                "Cinq cages fermées à double tour.",
                "Dix matchs sans encaisser. Les attaquants tirent la langue.",
                "Vingt. On cherche encore la porte.",
                "Quarante matchs inviolés. Tu déprimes toute une génération de buteurs.",
                "Soixante-quinze. Ta muraille se voit depuis l’espace.");
        say("STEEL_NERVES", "Tu as gagné %s matchs avec un seul but d’écart.",
                "Les fins de match tendues ? Ton moment préféré.",
                "Cinq fois d’un souffle. Ton cœur tient bien.",
                "Dix victoires au couteau. Quand ça brûle, tu refroidis.",
                "Vingt-cinq. Les autres tremblent, toi tu souris.",
                "Cinquante fois d’un but. Tu ne joues pas avec le feu, tu le diriges.",
                "Cent victoires sur le fil. Ton pouls devrait être étudié.");
        say("TERROR", "Tu as gagné %s matchs avec 3 buts d’écart ou plus.",
                "Trois victoires larges. Les adversaires regardent ailleurs.",
                "Cinq. On se raconte ton nom à voix basse.",
                "Dix démonstrations. Tu ne gagnes pas, tu écrases.",
                "Vingt-cinq. Certains annulent en voyant la composition.",
                "Cinquante corrections. Pense à leur laisser le ballon, parfois.",
                "Cent victoires écrasantes. On éteint la lumière en te voyant arriver.");
        say("TRIGGER", "Tu as marqué 2 buts ou plus dans %s matchs.",
                "Un but appelle l’autre. Tu réponds toujours.",
                "Cinq doublés. Le deuxième est devenu un réflexe.",
                "Dix. Quand tu en mets un, le gardien sait ce qui arrive.",
                "Vingt-cinq doublés. Une gâchette réglée au millimètre.",
                "Cinquante. Tu ne tires pas, tu signes.",
                "Cent doublés. Il faudrait des buts plus grands, par politesse. Ou plus petits.");
        say("SWISS_KNIFE", "Tu as marqué et fait une passe décisive dans %s matchs.",
                "Finir ou servir ? Tu ne choisis pas.",
                "Cinq fois les deux. Une lame pour chaque situation.",
                "Dix matchs complets. On ne sait plus où te marquer.",
                "Vingt-cinq. Le but ou la passe : pour eux, un problème insoluble.",
                "Cinquante fois. Il ne manque plus que le tire-bouchon.",
                "Cent matchs à tout faire. Un onze complet dans une seule paire de crampons.");
        say("FIRST_GOAL", "Tu as marqué ton premier but.",
                "On n’oublie jamais le premier. Nous non plus.");
        say("HAT_TRICK", "Tu as marqué 3 buts dans un match.",
                "Trois buts ! Le ballon du match est pour toi.");
        say("FESTIVAL", "Tu as marqué 5 buts dans un match.",
                "Cinq buts. Le gardien adverse a demandé ton numéro, et un câlin.");
        say("PLAYMAKER", "Tu as fait 5 passes décisives dans un match.",
                "Cinq caviars en un match. Service compris.");
        say("COMPLETE", "Tu as marqué et fait une passe décisive dans le même match.",
                "Un pour toi, un pour les autres. L’équilibre parfait.");
        say("SCORING_RUN", "Tu as marqué 3 matchs de suite.",
                "Trois matchs, trois fois au rendez-vous. Le but t’attend.");
        say("CLEAN_SHEET", "Ton équipe n’a pris aucun but dans un match.",
                "Zéro but encaissé. Le gardien a eu froid.");
        say("NARROW", "Tu as gagné avec un seul but d’écart.",
                "Un but suffit, quand c’est le bon.");
        say("STEAMROLLER", "Tu as gagné avec 5 buts d’écart.",
                "Cinq buts d’écart. Pense à leur dire bonjour la prochaine fois.");
        say("UNBEATEN", "Tu n’as pas perdu depuis 10 matchs.",
                "Dix matchs sans perdre. La défaite a perdu ton numéro, ne la rappelle pas.");

        say("THOUSAND_GOALS", "Tu as marqué 1 000 buts.",
                "Mille buts. Le suivant, on te le laisse : il faut bien mériter son nom.");
        say("INVINCIBLE", "50 matchs de suite sans perdre.",
                "Cinquante matchs sans courber l’échine. La défaite a perdu ton adresse.");

        // Recognition
        say("MAN_OF_THE_MATCH", "Homme du match : %s fois à ton compteur.",
                "Le vote est tombé : ce soir-là, c’était toi.",
                "Cinq fois. Ce n’est plus une surprise, c’est une tendance.",
                "Dix trophées. Pense à agrandir l’étagère.",
                "Vingt-cinq. Les autres votent par habitude.",
                "Cinquante fois au-dessus de tout le monde. Le projecteur te suit.",
                "Cent fois homme du match. On devrait donner ton nom au trophée.");
        say("CELEBRITY", "%s joueurs différents t’ont noté.",
                "Trente avis, une réputation.",
                "Cinquante joueurs savent ce que tu vaux.",
                "Soixante-quinze. On te salue sur des terrains que tu ne connais pas.",
                "Cent joueurs ont un avis sur toi. Et ils en parlent.",
                "Cent cinquante. Prévois un stylo pour les autographes.",
                "Deux cents joueurs. Ici, tout le monde a joué avec toi, ou le raconte.");
        say("SAFE_BET", "Tu as eu 7 ou plus dans %s matchs.",
                "Trois belles copies. On parie sur la quatrième ?",
                "Cinq fois au niveau. Tu ne déçois pas.",
                "Dix matchs à 7 ou plus. Un placement sans risque.",
                "Vingt-cinq. La banque centrale du foot à 5.",
                "Cinquante. Tu es cette personne qu’on appelle en premier.",
                "Cent matchs au-dessus de 7. Plus sûr que l’or.");
        say("VINTAGE", "Tu as eu 8 ou plus dans %s matchs.",
                "Deux grandes soirées. Le raisin était bon.",
                "Cinq grands crus en cave.",
                "Dix fois 8 ou plus. On te déguste en silence.",
                "Vingt millésimes d’exception. Les connaisseurs se bousculent.",
                "Quarante. Tu te bonifies à chaque saison.",
                "Soixante-quinze sommets. Un cru qu’on ne reverra pas de sitôt.");
        say("BACK_TO_BACK", "Homme du match deux matchs de suite.",
                "Deux fois d’affilée. La première, ils pouvaient encore discuter.");
        say("UNSTOPPABLE", "Homme du match trois matchs de suite.",
                "Trois de suite. Ils ont tout essayé, sauf te ligoter.");
        say("HERO_IN_DEFEAT", "Homme du match dans une défaite.",
                "Le score dit défaite. Tout le monde a vu autre chose.");
        say("UNSUNG", "Homme du match sans but ni passe décisive.",
                "Aucune statistique, et pourtant. Ceux qui savent, savent.");
        say("MASTERCLASS", "Tu as eu 9 ou plus sur un match.",
                "Une soirée à repasser au ralenti, avec de la musique.");
        say("WELL_KNOWN", "20 joueurs différents t’ont noté.",
                "Au quartier, on sait qui tu es. Et surtout comment tu joues.");
        say("ROCKET", "8 ou plus en vitesse sur tes 3 derniers matchs notés.",
                "Le temps qu’ils se retournent, tu as déjà marqué.");
        say("GUNNER", "8 ou plus en frappe sur tes 3 derniers matchs notés.",
                "Tes frappes devraient être déclarées en préfecture.");
        say("CONDUCTOR", "8 ou plus en passe sur tes 3 derniers matchs notés.",
                "Tout le monde joue juste, parce que c’est toi qui donnes le tempo.");
        say("MAGICIAN", "8 ou plus en technique sur tes 3 derniers matchs notés.",
                "Le ballon disparaît, le défenseur aussi. Aucun trucage.");
        say("ROCK", "8 ou plus en défense sur tes 3 derniers matchs notés.",
                "Ils ont essayé de passer. C’était une erreur.");
        say("GLUE", "8 ou plus en jeu collectif sur tes 3 derniers matchs notés.",
                "Sans toi, cinq joueurs. Avec toi, une équipe.");

        say("LIVING_LEGEND", "Tu as un badge Légende dans chacune des 5 familles à niveaux.",
                "Cinq familles, cinq légendes. On racontera tes matchs à ceux qui n’y étaient pas.");

        // Collective
        say("CHAMELEON", "Tu as joué avec %s coéquipiers différents.",
                "Dix styles différents, et tu t’es fait à tous.",
                "Vingt coéquipiers. Tu parles la langue de tout le monde.",
                "Quarante. Le temps d’un échauffement, et tu es chez toi.",
                "Soixante. Change l’équipe, garde le jeu.",
                "Cent coéquipiers. Tu pourrais remplir un amphi.",
                "Cent cinquante. Tu as joué avec la ville entière, ou presque.");
        say("RIGHT_HAND", "Tu as joué %s matchs avec le même coéquipier.",
                "Quinze matchs ensemble. Plus besoin de se parler.",
                "Vingt-cinq. Vous finissez vos passes et vos phrases.",
                "Cinquante. Si l’un manque, l’autre boite.",
                "Soixante-quinze matchs côte à côte. Ça vaut bien des mariages.",
                "Cent ! Un duo comme ça, on en fait des films.",
                "Deux cents matchs à deux. Les terrains passent, vous restez.");
        say("LOCKER_ROOM", "Une de tes équipes a atteint %s matchs vérifiés.",
                "Quinze matchs sous les mêmes couleurs. L’odeur du vestiaire en moins.",
                "Trente. Les blagues tournent en boucle, et c’est très bien.",
                "Cinquante matchs d’équipe. Le maillot commence à avoir une histoire.",
                "Cent matchs ensemble. Vous êtes un club, un vrai.",
                "Deux cents. On vous raconte aux nouveaux.",
                "Trois cents matchs. Ce vestiaire mérite une plaque, avec ton nom dessus.");
        say("TEAMMATE", "Tu as noté tes coéquipiers dans %s matchs.",
                "Dix matchs passés à la loupe. Ils te remercient.",
                "Vingt-cinq débriefs. Rien ne t’échappe.",
                "Cinquante. Tu repères un bon appel à quarante mètres.",
                "Cent matchs notés. Il te manque juste le survêtement et le sifflet.",
                "Deux cents. Les vrais coachs prennent des notes sur tes notes.",
                "Cinq cents matchs jugés. Tu as fait progresser toute une communauté.");
        say("NETWORK", "Tu as %s amis sur l’app.",
                "Cinq potes : de quoi faire une équipe.",
                "Dix amis. Le match est complet, tu peux réserver.",
                "Vingt-cinq. Trouver un remplaçant ? Dix secondes.",
                "Cinquante amis. Ton téléphone vibre plus que la tribune.",
                "Soixante-quinze. Tu pourrais monter un championnat.",
                "Cent amis. On ne te cherche plus, on passe par toi.");
        say("RECRUIT", "Tu as rejoint une équipe.",
                "Nouvelle équipe, nouveaux potes. Le plus dur : retenir les prénoms.");
        say("ARMBAND", "Tu es capitaine d’une équipe.",
                "Le brassard pèse plus lourd qu’il n’en a l’air. Il te va bien.");
        say("PILLAR", "Une de tes équipes a atteint 10 matchs vérifiés.",
                "Enlève-toi, et tout s’écroule. Alors reste là.");
        say("CAPTAIN", "Tu es capitaine d’une équipe à 20 matchs vérifiés.",
                "Vingt matchs à montrer la voie. On te suivrait n’importe où.");
        say("MULTI_TEAM", "Tu joues dans 3 équipes.",
                "Trois maillots. Vérifie la couleur avant de partir.");
        say("INSEPARABLE", "Tu es dans la même équipe depuis 6 mois.",
                "Six mois ensemble. On vous voit arriver de loin, et en bande.");
        say("CLUB_LIFE", "Tu es dans la même équipe depuis 2 ans.",
                "Deux ans de fidélité. Le mercato ne t’intéresse pas, et ça nous plaît.");
        say("DUO", "Tu as joué 10 matchs avec le même coéquipier.",
                "Dix matchs à deux. La télépathie, ça se travaille.");
        say("MIXER", "Tu as joué avec 30 coéquipiers différents.",
                "Trente coéquipiers. Avec toi, personne ne reste sur la touche.");
        say("DILIGENT", "Tu as noté tes coéquipiers 10 matchs de suite.",
                "Dix matchs notés sans un oubli. Les cartes des autres te doivent tout.");

        say("BROTHERS", "Tu as joué 500 matchs avec le même coéquipier.",
                "Cinq cents matchs côte à côte. Vous n’avez plus besoin de lever la tête.");

        // Secrets
        say("NIL_NIL", "Tu as fini un match à 0-0.",
                "0-0 au foot à 5. On ne savait même pas que c’était possible.");
        say("TEN_TEN", "Tu as fini un match à 10-10.",
                "10-10. Vingt buts, deux défenses en vacances, un grand souvenir.");
        say("ONE_MAN_SHOW", "Tu as marqué tous les buts de ton équipe, 3 au moins.",
                "Les autres étaient là aussi, paraît-il.");
        say("PAYBACK", "Tu as gagné sur le score inverse de ta défaite précédente.",
                "Même score, dans l’autre sens. La vengeance se mange au but près.");
        say("ANNIVERSARY", "Tu as joué le jour anniversaire de ton premier match.",
                "Un an de plus au compteur, et aucune bougie à souffler : tu courais.");
        say("CHRISTMAS", "Tu as joué le jour de Noël.",
                "La dinde attendra. Le Père Noël a laissé des crampons.");
        say("NEW_YEAR", "Tu as joué un 1er janvier.",
                "Première résolution de l’année : tenue dès le premier jour.");
        say("APRIL_FOOL", "Tu as joué un 1er avril.",
                "Ce badge est vrai. Promis. Regarde quand même dans ton dos.");
        say("FRIDAY_13", "Tu as joué un vendredi 13.",
                "Un vendredi 13, et tous tes os sont entiers. La chance, ça se provoque.");
        say("VALENTINE", "Tu as joué un 14 février.",
                "Ce soir-là, ton rendez-vous était rond et mesurait 62 cm de tour.");
        say("BASTILLE_DAY", "Tu as joué un 14 juillet.",
                "Le feu d’artifice, cette année-là, était sur le terrain.");
        say("IN_THE_SECRET", "Tu as débloqué 11 badges secrets.",
                "Plus une porte fermée. Garde le silence : les autres cherchent encore.");
    }
}
