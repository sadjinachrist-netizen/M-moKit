-- MémoKit · données de démonstration (développement et tests)
-- 6 domaines, des tags et 3 thèmes complets publiés. Les PDF référencés sont à téléverser dans le compartiment « documents ».

insert into public.domaines (nom, slug, description, icone, ordre) values
  ('Intelligence artificielle', 'intelligence-artificielle', 'Apprentissage automatique, vision, traitement du langage.', 'cpu', 1),
  ('Développement d''applications', 'developpement-applications', 'Applications web et mobiles : le produit livré.', 'code-2', 2),
  ('Cybersécurité', 'cybersecurite', 'Détection d''intrusion, sensibilisation, audit, cryptographie.', 'shield-check', 3),
  ('Réseaux', 'reseaux', 'Conception, supervision, virtualisation, télécoms.', 'network', 4),
  ('Génie logiciel', 'genie-logiciel', 'Méthodes, architecture, tests, qualité, DevOps.', 'layers', 5),
  ('Big Data', 'big-data', 'Collecte, stockage et analyse de gros volumes, tableaux de bord.', 'database', 6);

insert into public.tags (libelle) values
  ('vision par ordinateur'), ('mobile'), ('agriculture'), ('apprentissage automatique'),
  ('sensibilisation'), ('e-mail'), ('finance'), ('paiement mobile'), ('web'), ('hors ligne');

-- ---------------------------------------------------------------- Thème 1 : IA
insert into public.themes (id, domaine_id, titre, slug, resume, contexte, problematique, objectifs, niveau, duree_mois, prerequis, plan_type, pistes_extension)
values (
  '11111111-1111-4111-8111-111111111111',
  (select id from public.domaines where slug = 'intelligence-artificielle'),
  'Détection des maladies du manioc par vision IA',
  'detection-maladies-manioc-vision-ia',
  'Un modèle de classification d''images pour aider les agriculteurs à reconnaître les maladies des feuilles de manioc.',
  'Le manioc est l''une des principales cultures vivrières du Togo. Des maladies comme la mosaïque ou la striure brune réduisent fortement les récoltes, et les agriculteurs n''ont pas toujours un technicien à proximité pour les identifier.',
  'Comment permettre à un agriculteur d''identifier une maladie du manioc à partir d''une simple photo de feuille, même sans connexion internet ?',
  'Constituer ou adapter un jeu d''images de feuilles saines et malades. Entraîner et comparer au moins deux modèles de classification. Intégrer le meilleur modèle dans un outil utilisable sur le terrain. Évaluer la précision et le temps de réponse sur des photos réelles.',
  'intermediaire', 4,
  'Python et bases de l''apprentissage automatique ; un téléphone Android pour les tests ; Google Colab pour l''entraînement.',
  'Introduction générale ; état de l''art ; analyse des besoins ; conception ; données et modèles ; réalisation et tests ; conclusion et perspectives.',
  'Ajouter d''autres cultures (maïs, igname) ; estimer la gravité de la maladie ; conseils de traitement adaptés.'
);

insert into public.approches (theme_id, ordre, titre, description, technologies, livrables, points_forts) values
  ('11111111-1111-4111-8111-111111111111', 1, 'Application mobile hors ligne', 'Le modèle compressé tourne directement sur le téléphone.', '{Flutter,"TensorFlow Lite"}', 'Application Android, modèle compressé', 'Fonctionne sans réseau'),
  ('11111111-1111-4111-8111-111111111111', 2, 'Plateforme web et API', 'Les photos sont envoyées à une API qui renvoie le diagnostic.', '{Next.js,FastAPI,PyTorch}', 'API d''analyse, interface web, historique', 'Modèle facile à mettre à jour'),
  ('11111111-1111-4111-8111-111111111111', 3, 'Boîtier embarqué', 'Une caméra reliée à un Raspberry Pi analyse les feuilles sur place.', '{"Raspberry Pi",OpenCV}', 'Prototype matériel, rapport de tests', 'Démonstration physique marquante');

insert into public.ressources (theme_id, titre, url, type) values
  ('11111111-1111-4111-8111-111111111111', 'Compétition Kaggle : classification des maladies du manioc', 'https://www.kaggle.com/c/cassava-leaf-disease-classification', 'dataset'),
  ('11111111-1111-4111-8111-111111111111', 'Documentation TensorFlow Lite', 'https://www.tensorflow.org/lite', 'documentation');

insert into public.documents (theme_id, type, titre, chemin, taille_ko) values
  ('11111111-1111-4111-8111-111111111111', 'cahier_des_charges', 'Cahier des charges modèle', 'themes/11111111-1111-4111-8111-111111111111/cahier_des_charges.pdf', 420),
  ('11111111-1111-4111-8111-111111111111', 'cahier_analyse', 'Cahier d''analyse', 'themes/11111111-1111-4111-8111-111111111111/cahier_analyse.pdf', 1100),
  ('11111111-1111-4111-8111-111111111111', 'cahier_conception', 'Cahier de conception', 'themes/11111111-1111-4111-8111-111111111111/cahier_conception.pdf', 860),
  ('11111111-1111-4111-8111-111111111111', 'document_strategique', 'Document stratégique', 'themes/11111111-1111-4111-8111-111111111111/document_strategique.pdf', 310);

-- ---------------------------------------------------------------- Thème 2 : cybersécurité
insert into public.themes (id, domaine_id, titre, slug, resume, contexte, problematique, objectifs, niveau, duree_mois, prerequis)
values (
  '22222222-2222-4222-8222-222222222222',
  (select id from public.domaines where slug = 'cybersecurite'),
  'Plateforme de sensibilisation au phishing pour une administration',
  'plateforme-sensibilisation-phishing',
  'Des simulations d''e-mails piégés et un parcours de formation pour apprendre aux agents à reconnaître l''hameçonnage.',
  'Les administrations et les PME sont la cible de campagnes d''hameçonnage de plus en plus crédibles. Les agents sont rarement formés à reconnaître un e-mail frauduleux.',
  'Comment mesurer et améliorer la vigilance des agents d''une administration face aux e-mails d''hameçonnage ?',
  'Concevoir des scénarios d''e-mails réalistes et éthiques. Mesurer le taux de clics avant et après formation. Proposer un parcours de formation court. Produire un tableau de bord des résultats.',
  'debutant', 3,
  'Bases du web et des réseaux ; notions de sécurité ; accord écrit de l''organisation testée.'
);

insert into public.approches (theme_id, ordre, titre, description, technologies, livrables, points_forts) values
  ('22222222-2222-4222-8222-222222222222', 1, 'Simulation de campagnes', 'Envoi de campagnes simulées avec un outil open source, puis analyse des résultats.', '{GoPhish,Python}', 'Campagnes paramétrées, rapport d''analyse', 'Mesure réelle du comportement'),
  ('22222222-2222-4222-8222-222222222222', 2, 'Parcours de formation en ligne', 'Une plateforme de modules courts avec quiz et suivi des progrès.', '{Next.js,Supabase}', 'Plateforme web, contenus de formation', 'Réutilisable par toute l''organisation');

insert into public.ressources (theme_id, titre, url, type) values
  ('22222222-2222-4222-8222-222222222222', 'GoPhish, outil open source de simulation', 'https://getgophish.com', 'documentation');

insert into public.documents (theme_id, type, titre, chemin, taille_ko) values
  ('22222222-2222-4222-8222-222222222222', 'cahier_des_charges', 'Cahier des charges modèle', 'themes/22222222-2222-4222-8222-222222222222/cahier_des_charges.pdf', 380),
  ('22222222-2222-4222-8222-222222222222', 'document_strategique', 'Document stratégique', 'themes/22222222-2222-4222-8222-222222222222/document_strategique.pdf', 290);

-- ---------------------------------------------------------------- Thème 3 : développement
insert into public.themes (id, domaine_id, titre, slug, resume, contexte, problematique, objectifs, niveau, duree_mois, prerequis)
values (
  '33333333-3333-4333-8333-333333333333',
  (select id from public.domaines where slug = 'developpement-applications'),
  'Application de suivi des tontines sur mobile',
  'application-suivi-tontines',
  'Gestion des cotisations, des tours de bénéficiaires et des rappels pour les groupes d''épargne.',
  'Les tontines sont très répandues au Togo, mais leur suivi repose souvent sur un cahier ou des messages WhatsApp, source d''oublis et de litiges.',
  'Comment rendre le suivi d''une tontine transparent et fiable pour tous ses membres, avec un simple téléphone ?',
  'Modéliser les règles d''une tontine (montant, fréquence, ordre des tours). Enregistrer les cotisations et les retards. Envoyer des rappels automatiques. Afficher un historique partagé et vérifiable.',
  'debutant', 3,
  'Bases du développement web ou mobile ; notions de base de données.'
);

insert into public.approches (theme_id, ordre, titre, description, technologies, livrables, points_forts) values
  ('33333333-3333-4333-8333-333333333333', 1, 'Application mobile', 'Une application Android pour les membres et le trésorier.', '{Flutter,Firebase}', 'Application Android, guide utilisateur', 'Proche des usages réels'),
  ('33333333-3333-4333-8333-333333333333', 2, 'Application web progressive', 'Une application web installable, utilisable hors ligne.', '{Next.js,PostgreSQL}', 'Application web, base de données, tests', 'Une seule base de code pour tous les appareils');

insert into public.documents (theme_id, type, titre, chemin, taille_ko) values
  ('33333333-3333-4333-8333-333333333333', 'cahier_des_charges', 'Cahier des charges modèle', 'themes/33333333-3333-4333-8333-333333333333/cahier_des_charges.pdf', 350);

-- ---------------------------------------------------------------- Tags et publication
insert into public.theme_tags (theme_id, tag_id)
select '11111111-1111-4111-8111-111111111111'::uuid, id from public.tags where libelle in ('vision par ordinateur', 'mobile', 'agriculture', 'apprentissage automatique')
union all
select '22222222-2222-4222-8222-222222222222'::uuid, id from public.tags where libelle in ('sensibilisation', 'e-mail')
union all
select '33333333-3333-4333-8333-333333333333'::uuid, id from public.tags where libelle in ('finance', 'mobile', 'hors ligne');

-- Le déclencheur controle_publication vérifie RG-05 au moment de la publication.
update public.themes set statut = 'publie'
where id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333');
