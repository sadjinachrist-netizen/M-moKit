import { normaliser } from "@/lib/catalogue/filtres";

/**
 * Établissements d'enseignement supérieur du Togo : liste officielle 2026-2027 du ministère délégué chargé de
 * l'Enseignement supérieur et de la Recherche, signée le 24 juillet 2026. Ce sont des propositions : un étudiant peut
 * écrire une école qui n'y est pas.
 */
export const ETABLISSEMENTS = [
  {
    label: "Établissements publics",
    items: [
      "Université de Lomé (UL)",
      "Université de Kara (UK)",
      "Institut Africain d’Informatique (IAI-Togo)",
      "École Nationale Polytechnique (ENP)",
      "École Normale Supérieure d’Atakpamé (ENS)",
      "École Africaine des Métiers de l’Architecture et de l’Urbanisme (EAMAU)",
      "École Nationale des Auxiliaires Médicaux (ENAM)",
      "Centre de Formation aux Métiers de l’Industrie (CFMI)",
      "Centre International de Recherche et d’Étude de Langues, Village du Bénin (CIREL-VB)",
      "Centre Régional de Formation pour l’Entretien Routier (CERFER)",
      "Institut de Formation Fiscale et Douanière (IFFD-OTR)",
      "Institut National de Formation Agricole de Tové (INFA)",
      "Institut Régional d’Enseignement Supérieur et de Recherche en Développement Culturel (IRES-RDEC)",
    ],
  },
  {
    label: "Établissements privés",
    items: [
      "Adaptation Finance Academy (AFA)",
      "American Institute of Commonwealth-Togo (AIC-Togo)",
      "Ascencia Keyce (ex Institut Collège de Paris Supérieur)",
      "Carrefour Informatique et Bureautique, Institut des Nouvelles Technologies Appliquées (CIB-INTA)",
      "Centre de Formation Bancaire du Togo (CFBT)",
      "Centre de Formation Supérieure SartenMode (CFS-SartenMode)",
      "Centre de Formation Supérieure Tarso (CFST)",
      "Centre de Perfectionnement aux Techniques Économiques et Commerciales (CPTEC)",
      "Centre Informatique de Formation et d’Orientation Professionnelle (CIFOP)",
      "Centre Omnithérapeutique Africain (COA)",
      "École d’Ingénieurs en Topographie et en Équipement (SUP-TOPO)",
      "École de Droit de Lomé",
      "École de Finance",
      "École des Cadres",
      "École des Micro-Entrepreneurs du Centre (EMC-Sokodé)",
      "École Maritime du Togo (EMARITO)",
      "École Supérieure d’Administration et de Gestion Notre Dame de l’Église (ESAG-NDE)",
      "École Supérieure d’Audit et de Management (ESAM)",
      "École Supérieure d’Esthétique Appliquée Pharm-A-Peau (ESEA-Q’LS)",
      "École Supérieure d’Informatique et de Gestion (ESIG GLOBAL SUCCESS)",
      "École Supérieure d’Informatique, de Business et d’Administration (ESIBA)",
      "École Supérieure d’Ingénierie Sainte Marie-Stella-Togo (ESIMS-TOGO)",
      "École Supérieure d’Ingénieurs d’Aného (ESIA)",
      "École Supérieure de Commerce et de l’Économie Numérique (ESCEN)",
      "École Supérieure de Communication et de Gestion (ESCG-Tsévié)",
      "École Supérieure de Formation Professionnelle FIMAC (ESFP-FIMAC)",
      "École Supérieure de Gestion, d’Informatique et des Sciences (ESGIS)",
      "École Supérieure de l’Aéronautique et des Technologies (ESAT-Togo)",
      "École Supérieure de Management (ESMA)",
      "École Supérieure de Relations Internationales et de Diplomatie (ESRID)",
      "École Supérieure de Technologie, du Cinéma et de l’Audiovisuelle (ESTECA)",
      "École Supérieure des Affaires (ESA)",
      "École Supérieure des Arts de la Mode et des Arts Plastiques (ESAMOD)",
      "École Supérieure des Arts et Sciences du Numérique (ESASN)",
      "École Supérieure des Études Cinématographiques (ESEC)",
      "École Supérieure des Ponts et Chaussées (ESPC)",
      "École Supérieure des Sciences de l’Ingénieur et de Gestion (ESSIG)",
      "École Supérieure des Sciences Économiques, de Gestion et de la Statistique Dr DJOKA",
      "École Supérieure des Techniques Appliquées aux Bâtiments (ESTABAT)",
      "École Supérieure des Techniques et Arts de la Communication (ESTAC)",
      "École Supérieure du Tourisme et d’Hôtellerie Stella Matutina (ESTH-SM)",
      "École Supérieure le Miel de Kpové-Zion",
      "Faculté de Théologie des Assemblées de Dieu (FATAD)",
      "FORMATEC",
      "Global University School of Science and Technology (GUST)",
      "Haute École de Technologies et de Management des Lacs (HETML)",
      "Haute Technologie d’Informatique et Bureautique Atlantis (HTIB-ATLANTIS)",
      "Hautes Études de Sciences et Technologies (HEST)",
      "Hôtel École Avenida",
      "Hôtel École Concordia",
      "Institut Africain d’Administration et d’Études Commerciales (IAEC)",
      "Institut Africain de Développement Sanitaire et Social (IADSS)",
      "Institut Africain des Sciences, des Technologies et des Métiers (IASTM)",
      "Institut Africain Le Leadership",
      "Institut Consortium Saint John Révélation",
      "Institut de Formation aux Normes et Technologies de l’Informatique (IFNTI-Sokodé)",
      "Institut de Formation et de Recherche Interdisciplinaires en Sciences de Santé et d’Éducation (IFRISSE)",
      "Institut de Formation et de Recherche pour le Développement Durable (IFORDD)",
      "Institut de Formation Technique Supérieure (IFTS)",
      "Institut de Mathématique, des Sciences et Technologies (IMaST)",
      "Institut de Recherche et de Formation en Développement Local (IRFODEL-CENTRE)",
      "Institut de Technologie IPNET (IPNET IT)",
      "Institut des Hautes Études des Relations Internationales et Stratégiques (IHERIS)",
      "Institut des Sciences Économiques, de Gestion, de Technologies et de la Sécurité Sociale (IFOMESS-Kara)",
      "Institut des Sciences, Technologies et Arts (ISTA-Kara)",
      "Institut des Technologies Avancées (JUMAU ITA)",
      "Institut du Génie Biomédical (IGEB)",
      "Institut Polytechnique des Bâtiments et des Travaux Publics (IPBTP)",
      "Institut Polytechnique Jameson (IPJ)",
      "Institut Supérieur Agata Carelli (ISAC)",
      "Institut Supérieur Agro-pastoral de Biotechnologie et de l’Environnement (ISAPAB-Togo)",
      "Institut Supérieur Bilingue d’Informatique et de Calcul Auguste Le Grand (ISBIC-ALG)",
      "Institut Supérieur d’Administration, des Sciences Économiques et de Gestion (ISAGES)",
      "Institut Supérieur de Bâtiment Ayin’a (ISBA)",
      "Institut Supérieur de Droit et d’Interprétariat (ISDI)",
      "Institut Supérieur de Management Adonaï (ISM ADONAÏ)",
      "Institut Supérieur de Management et de Développement (ISMAD)",
      "Institut Supérieur de Management Industriel et Environnemental (ISMIE)",
      "Institut Supérieur de Management Mgr Bakpessi (ISMB)",
      "Institut Supérieur de Technologies et de Management (ISTM)",
      "Institut Supérieur des Langues et des Affaires (ISLA)",
      "Institut Supérieur des Sciences Économiques et Commerciales (ISSEC-KOUVAHEY)",
      "Institut Supérieur Don Bosco",
      "Institut Supérieur La Maîtrise",
      "Institut Supérieur Le Technocrate",
      "Institut Supérieur Privé de Management (IPM)",
      "Institut Universitaire Global Wealth",
      "Institut Universitaire LUCAS University College",
      "Institut Universitaire Nobel (IUN)",
      "Institute of Strategy and Leadership (ISL)",
      "International School of Technology and Business (ISTB)",
      "Knowbridge University Institute",
      "Lomé Business School (LBS)",
      "SIGMA, école préparatoire",
      "Social and Inclusive Business Institute of Togo (SIBI-Togo)",
      "Univers du Leadership International de XOESE (Univers XOESE)",
      "Université Catholique de l’Afrique de l’Ouest, Unité Universitaire du Togo (UCAO-UUT)",
    ],
  },
];

const mots = (texte: string) => normaliser(texte).split(/[^a-z0-9]+/).filter(Boolean);

/** Chaque mot tapé doit commencer un mot du nom : « univ lome », « iai » ou « ecole ponts ». */
export function correspond(nom: string, saisie: string) {
  const duNom = mots(nom);
  return mots(saisie).every((mot) => duNom.some((m) => m.startsWith(mot)));
}

/** « ul » ou « universite de lome » deviennent « Université de Lomé (UL) » ; une école inconnue reste telle qu'écrite. */
export function nomOfficiel(saisie: string) {
  const cle = (texte: string) => mots(texte).join(" ");
  const cherche = cle(saisie);
  const formes = (nom: string) => [nom, ...(nom.match(/^(.+) \((.+)\)$/)?.slice(1) ?? [])].map(cle);
  return ETABLISSEMENTS.flatMap(({ items }) => items).find((nom) => formes(nom).includes(cherche)) ?? saisie;
}
