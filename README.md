# Farnsworth v1.5.5

Indice dei moduli: `index.html`, con ricerca (`menu.js`) e ultimi calcoli. Modulo 01 (`unita.html`): unità di misura. Modulo 02 (`volumi.html`): volumi e superfici di tank e vessel. Modulo 03 (`vapore.html`): proprietà H₂O. Modulo 04 (`ammoniaca.html`): proprietà dell’ammoniaca. Modulo 05 (`co2.html`): proprietà della CO₂. Modulo 06 (`calcoli.html`): calcoli vari. Modulo 07 (`potere.html`): potere calorifico. Modulo 08 (`tubi.html`): tubazioni. Modulo 09 (`aria.html`): aria umida. App statica, in italiano, senza backend, telemetria o dipendenze esterne.

## Avvio

Estrai tutti i file e apri `index.html` in un browser. Nel modulo 02 le quote sono interne, in m, mm, ft o in (piedi e pollici decimali); il livello è riferito al punto interno più basso. I risultati hanno due decimali e sono in m³ e m² con quote in m o mm, in ft³ e ft² con quote in ft o in; un valore non nullo sotto 0,005 appare come “< 0,01”. Il cambio di unità converte i valori inseriti. Vale in tutti i moduli: per i 7, 8, 9 e per PQ/TQ e Miscela lo fa `guard.js`. Usa la virgola o il punto decimale, senza separatori delle migliaia: un valore come `1.500` è segnalato come ambiguo in tutti i moduli. Le quote comuni si conservano quando cambi geometria.

## Grafica

Ogni calcolo è disegnato come una linea di processo: blu ciò che entra, un simbolo per l'operazione, arancio ciò che esce. In PQ/TQ i colori seguono il segno del duty e con duty zero lo scambiatore diventa una valvola. `flow.js` dispone gli elementi già creati dai moduli e non fa calcoli; `style.css` contiene colori (chiaro e scuro) e misure. Il carattere Barlow Semi Condensed è in `font/`, licenza SIL OFL. Gli ultimi calcoli restano solo nel browser.

## Geometrie e convenzioni

- Tank cilindrico verticale o rettangolare: fondo piano, aperto o con tetto piano.
- Vessel cilindrico orizzontale o verticale: due fondi configurabili separatamente: piani, conici concentrici o bombati. Per un tronco di cono è inclusa la chiusura piana del diametro terminale; diametro terminale zero per il cono a punta.
- Vessel sferico: calotta sferica per volume liquido e area bagnata.
- Il pelo libero è distinto dall'area bagnata. A vuoto è zero; a pieno è zero per i recipienti chiusi, mentre nei tank aperti è l'area della sezione sommitale.
- Le aree di giunzione fra mantello e fondi non sono pareti e non sono conteggiate. Il volume è geometrico, non operativo. Nessuna correzione per inclinazione, internals, bocchelli o raccordi.

## Sketch interattivo

La sezione ortografica si aggiorna durante l'inserimento delle quote, senza premere Calcola. Il profilo usa una scala uniforme per gli assi della vista; la zona azzurra è la sezione del liquido, non la percentuale di volume. Il livello h è riferito al punto interno più basso. Per il tank rettangolare è presente anche la pianta. Per i vessel orizzontali senza boot è presente anche la sezione trasversale del mantello. Assi e giunzioni sono tratteggiati; A, B e F indicano le profondità complessive dei fondi, cA, cB e cF i bordi dritti, X la distanza dell'asse del boot dall'inizio del mantello. Il disegno è schematico, non costruttivo. Con livello non valido si mostra solo il profilo; con quote mancanti o impossibili compare lo schema delle sigle.

## Fondi bombati: modelli geometrici

| Opzione | Profilo interno utilizzato |
| --- | --- |
| Ellittico 2:1 ASME | Semiellissoide ideale, profondità Di/4 |
| ASME 2:1, approssimazione a due archi | Rc = 0,90 Di, r = 0,17 Di |
| Pseudoellittico DIN 28013 | Due archi tangenti: Rc = 0,80 De, r = 0,154 De |
| Semiellittico NF E 81-103 | Semiellissoide ideale 1,9:1, profondità Di/3,8 |
| Semiellittico Tipo F | Profilo nominale Tecnofondi a due archi: Rc = 0,80 De, r = De/6,5. I raggi possono essere sostituiti con quelli del disegno del costruttore. |

Di è il diametro interno; De = Di + 2s, con s spessore del fondo. I raggi Rc e r sono raggi interni. Per i profili a due archi la profondità risulta dalla tangenza geometrica, non da una seconda formula empirica. Lo spessore zero equivale a usare Di come riferimento nominale per De, non rappresenta una lamiera reale.

Il collarino cilindrico (bordo dritto) si imposta per ciascun fondo; vuoto equivale a 0. Se lo inserisci separatamente, escludilo dalla lunghezza del mantello; se è già incluso nella quota del tratto cilindrico, lascialo a 0. Non sono applicati minimi costruttivi, tolleranze, verifiche di codice o verifiche meccaniche. Per una geometria as-built usa il disegno del costruttore; non usare il modello come tabella di taratura.

Riferimenti geometrici: [S.I.F.E.A. (ASME 2:1 e DIN 28013)](https://www.sifea.it/products/0001.html), [KÖNIG + CO. (profondità 2:1)](https://www.koenig-co.de/en/products/tank-heads/elliptical-head.html), [De Plaatijzerindustrie (base dei raggi DIN)](https://plaatijzerindustrie.com/korfboogbodem/), [AFNOR (NF E 81-103)](https://norminfo.afnor.org/consultation/117149), [Tecnofondi (Tipo F)](https://tecnofondi.it/prodotti/fondi-tipo-f/).

## Boot inferiore opzionale (v0.2.2)

Disponibile solo per il vessel cilindrico orizzontale. Il boot è un cilindro verticale, centrato trasversalmente e aperto direttamente nel mantello. Si impostano diametro interno, lunghezza cilindrica sotto la quota del punto più basso del mantello, posizione assiale (dal bordo sinistro del solo mantello, vuota per il centro) e tipo di fondo. L'apertura deve rientrare nel mantello e il diametro del boot deve essere inferiore al diametro del vessel. Per fondi bombati, il collarino inserito si aggiunge alla lunghezza cilindrica del boot: non inserirlo due volte.

Con boot attivo, h = 0 al punto interno più basso del fondo del boot. La quota del punto più basso del mantello è la lunghezza cilindrica del boot più la profondità complessiva del suo fondo. Sotto questa quota il liquido è solo nel boot; sopra, si estende al vessel. Con boot attivo lo sketch mostra una sola vista laterale longitudinale, con entrambi i fondi del vessel e il boot sotto il mantello nella posizione impostata.

L'innesto a sella è modellato come intersezione ideale tra i due cilindri: il volume già incluso nel vessel non è contato due volte e l'apertura è sottratta alla superficie interna e bagnata del mantello. Nella zona di transizione, il pelo libero è l'area dell'unione delle sezioni orizzontali. Non si modellano sporgenze interne, raccordi reali, spessori dell'innesto, geometrie disassate trasversalmente o interfacce tra due liquidi.

Caso di prova: vessel Ø 2 m, mantello 3 m, fondi piani, boot Ø 0,5 m con tratto cilindrico 0,6 m e fondo piano, h = 0,3 m. Il liquido è solo nel boot: 0,058904862 m³ e pelo libero 0,196349541 m².

## Metodo

Tank, sfera, cilindro verticale e fondi verticali: formule geometriche. Per un tronco di cono di lunghezza assiale L e raggi r1 e r2: V = π L (r1² + r1 r2 + r2²)/3; area laterale = π (r1 + r2) √(L² + (r2 − r1)²).

Cilindro orizzontale: area del segmento circolare × lunghezza per il volume, arco bagnato × lunghezza per la superficie laterale bagnata, corda × lunghezza per il pelo libero. Nei fondi conici orizzontali si integrano queste grandezze lungo il profilo a raggio variabile: Simpson composito con 256 intervalli e cambio di variabile alle tangenti. Per la superficie laterale si usa la lunghezza lungo la generatrice, non la profondità assiale.

Per i fondi bombati, il disegno e il motore condividono il profilo parametrico in `heads.js`. I volumi e le superfici sono integrati sulle sezioni circolari e sulle generatrici. Per il vessel verticale il pelo libero è l’area del disco alla quota del liquido; per l’orizzontale è l’integrale della corda bagnata lungo l’asse. Il profilo grafico è campionato, mentre i calcoli integrano il profilo analitico.

## Modulo 03 · Proprietà H₂O

Formulazione a scelta: IAPWS-95 (`iapws95.js`), più accurata vicino al punto critico, oppure IAPWS-IF97, predefinita e base delle *ASME International Steam Tables for Industrial Use*. Stati: liquido o vapore saturo a P o T nota, bifasico a titolo noto, surriscaldato, sottoraffreddato, oppure riconoscimento automatico da T e P. Ogni unità di pressione si sceglie assoluta o relativa (bara, barg, psia, psig…); il calcolo converte sempre in assoluta, con pressione atmosferica modificabile (standard 1,01325 bar).

Proprietà: T, P, titolo, volume specifico, densità, Z, entalpia, entropia, energia interna, Helmholtz, Gibbs, cp, cv, cp/cv, espansione termica, compressibilità isoterma, Joule-Thomson, viscosità dinamica e cinematica, conduttività, Prandtl, tensione superficiale, costante dielettrica. Sistemi di unità: metrico, SI, tecnico, US e misto, con pressione, temperatura, lunghezza, energia e massa a scelta. Negli stati saturi si scrive T oppure P e l’altra si calcola.

- Campo IF97: 0–800 °C fino a 100 MPa, 800–2000 °C fino a 50 MPa. Trasporto fino a 900 °C (IAPWS R12-08 e R15-11, forma industriale), dielettrica fino a 600 °C (R8-97), tensione superficiale in saturazione (R1-76).
- Nella regione 3 la densità si ricava per bisezione dall'equazione di base, non dalle equazioni inverse approssimate.
- Campo IAPWS-95: 0–1000 °C fino a 100 MPa, con i contributi critici completi di viscosità e conduttività.
- Vicino al punto critico le proprietà derivate di IF97 possono scostarsi di oltre il 10% da IAPWS-95: l'app lo segnala.
- `steam-data.js` contiene i coefficienti, `steam.js` il motore, `steam-app.js` l'interfaccia, `steam.test.cjs` i valori di verifica pubblicati da IAPWS.

## Modulo 01 · Unità di misura

44 grandezze e 492 unità, con ricerca per nome o per unità, tabella completa, formato dei numeri e copia. `units.js` contiene i fattori, costruiti dalle definizioni esatte (pollice, libbra, g standard, caloria e Btu IT); `units-app.js` l'interfaccia; `units.test.cjs` andata e ritorno su tutte le coppie e valori noti.

## Modulo 04 · Ammoniaca

Stessa interfaccia del modulo 03 (`steam-app.js`), con il motore `ammonia.js`: equazione di stato NIST di Gao, Wu, Bell, Harvey e Lemmon (JPCRD 52, 013102, 2023); viscosità e conduttività di Monogenidou, Assael e Huber (JPCRD 47, 023102 e 043101, 2018); tensione superficiale di Mulero et al. (2012). Campo: dal punto triplo (195,49 K) a 725 K, fino a 100 MPa. Riferimento: h = s = 0 per il liquido saturo al punto triplo. La costante dielettrica è indicativa e solo per il liquido. Sotto 10 °C la conduttività del liquido è data anche con la correlazione di Tufeu et al. (1984), perché i dati sperimentali sono discordi.

La saturazione è risolta con l'uguaglianza di pressione ed energia di Gibbs. `ammonia.test.cjs` contiene i valori di controllo pubblicati per il trasporto e le verifiche di coerenza.

## Modulo 06 · Calcoli vari

- **6.1 Costante R** nelle unità scelte, come pressione × volume o come energia.
- **6.2 Portata di gas** volumetrica ⇄ massica: volume effettivo, normale, standard o standard US; densità nota, massa molare con Z = 1 o Z noto, Peng-Robinson, oppure uno dei 18 gas in elenco (H₂O, NH₃ e CO₂ con le equazioni di riferimento, gli altri con Peng-Robinson).
- **6.3 Viscosità** cinematica ⇄ dinamica.
- **6.4 Reynolds**, regime di moto, fattore di attrito (Colebrook-White), perdita di carico distribuita e punto operativo sul diagramma di Moody.
- **6.5 Composizione** molare ⇄ in massa, con massa molare calcolata dalla formula (pesi atomici IUPAC) o dal nome comune, massa molare media e portate per componente. Input e risultati stanno nella stessa tabella; si può incollare da Excel.
- **6.6 Interpolazione** semplice (lineare o logaritmica, anche inversa) e doppia.

`calc.js` è il motore, `calc-app.js` l'interfaccia, `calc.test.cjs` i test.

## Modulo 07 · Potere calorifico

- **7.1 Gas:** LHV e HHV di una miscela in % molare o in massa, in unità di massa, volume o moli; potenza termica dalla portata, densità relativa e indice di Wobbe. Valori ISO 6976:2016, gas ideale.
- **Specifica di rete (7.1):** controllo di indice di Wobbe, PCS, densità relativa e CO₂/O₂/H₂/CO con i limiti della rete di trasporto italiana o con limiti propri; gas reale come ISO 6976:2016.
- **7.3 Aria, fumi, CO₂ e NOx:** aria stechiometrica ed effettiva (da O₂ nei fumi o eccesso d'aria), portata e composizione dei fumi, punto di rugiada, CO₂ emessa; NOx riportati all'O₂ di riferimento e convertiti in mg/Nm³, ppmv, g/GJ, kg/h e t/anno, con il massimo teorico dall'azoto del combustibile.
- **7.2 Liquidi e solidi:** HHV stimato dall'analisi elementare (Channiwala-Parikh), oppure passaggio HHV ⇄ LHV da idrogeno e umidità.

`hv.js` è il motore, `hv-app.js` l'interfaccia, `hv.test.cjs` i test.

## Novità v0.2.4

- Ogni campo mostra la sua sigla, la stessa riportata sullo sketch; il campo attivo evidenzia la quota.
- Nessun valore iniziale inventato: finché mancano le quote compare uno schema non in scala con le sigle. Resta preselezionato solo il fondo ellittico 2:1 ASME. I campi facoltativi vuoti valgono come indicato accanto al campo.
- Controlli in `rules.js`: quote impossibili (bloccano il calcolo) e valori fuori standard (avviso in rosso, il calcolo resta disponibile).

| Avviso | Limite |
| --- | --- |
| L/D dei vessel cilindrici | 2,5–5, pratica usuale per separatori e accumulatori; L tra le linee di tangenza |
| Diametro del boot | ASME VIII-1 UG-36(b)(1): Ø D ≤ 1520 mm → D/2, max 508 mm; oltre → D/3, max 1000 mm |
| Semiangolo dei fondi conici | massimo 30° senza raccordo toroidale o verifica speciale |
| Bordo dritto DIN 28013 | almeno 3 volte lo spessore, se entrambi inseriti |

## Novità v0.2.3

- Nuove unità: piedi (ft) e pollici (in), con risultati in ft³ e ft².
- Risultati con due cifre decimali.
- Boot a filo del mantello non più rifiutato per arrotondamento delle quote in mm.
- Il livello massimo mostrato a video è accettato anche se arrotondato e vale come recipiente pieno.
- In mm, `1.500` non è più letto come 1,5 mm: l'app chiede di chiarire.
- Il cambio di geometria conserva le quote comuni; i messaggi di errore indicano il campo.
- Corretto il ripristino dell'unità dopo la ricarica della pagina.
- Su telefono: nessuno scorrimento orizzontale della pagina e quote dello sketch leggibili.

## Pubblicare una nuova versione

Aggiorna il numero in `version.json` e nelle nove pagine (testo in alto e `?v=`). All'apertura `update.js` legge `version.json` dalla rete e ricarica la pagina se è vecchia; se l'app era già aperta mostra un pulsante, così i dati scritti non si perdono.

## Test

Con Node.js: `for t in *.test.cjs; do node $t; done`. Verifiche su formule note, vuoto/pieno, simmetria orizzontale, input non validi e relazione dV/dh = area del pelo libero.

## GitHub Pages

Crea un repository `aiuto-ingegnere`, carica i file estratti nella radice di `main` (incluso `.nojekyll`), quindi seleziona Settings → Pages → Deploy from a branch → main → /(root) → Save. Non caricare dati di progetto o file riservati in un repository pubblico.

## Struttura

`geometry.js` contiene il motore indipendente dalla UI; `sketch.js` genera le viste parametriche; `app.js` collega i campi al motore; `volumi.html` e `style.css` definiscono l'interfaccia. `geometry.test.cjs` contiene i test ripetibili. `num.js` è l'unico punto in cui si leggono i numeri scritti dall'utente (virgola, punto, migliaia, segno meno) e si rende sicuro il testo: tutti i moduli lo caricano per primo.

### Modulo 05 · CO₂
- Proprietà della CO₂ pura (R744) con l'equazione di stato di Span e Wagner (1996), viscosità Laesecke-Muzny (2017), conduttività Huber (2016), tensione superficiale Mulero (2012); riferimento IIR; avviso per il solido (linee di fusione e sublimazione) e per la neve carbonica sotto 5,18 bar. Sezioni 5.1 Proprietà e 5.2 Calcolo PQ / TQ come per l'ammoniaca.

### Modulo 06 · 6.7 Regressione
- Tabella x, y (anche incollata da Excel): lineare, polinomiale fino al 6° grado, esponenziale, potenza, logaritmica, iperbolica, Arrhenius, Antoine; scala di y lineare o logaritmica (log₁₀ o ln, cambia formula, coefficienti e asse del grafico), forma dell'equazione, coefficienti calcolati, R², R² corretto, scarti, curva consigliata, calcolo di y da x e di x da y, grafico con scala lineare o logaritmica.

### Modulo 08 · Tubazioni
- **8.1 Dimensioni del tubo:** ASME B36.10M e B36.19M con tutti gli schedule insieme, EN 10220 con spessori preferiti, spessore libero, 13 materiali, tabella di confronto degli schedule: DE, spessore, DI, sezione, peso vuoto e pieno d'acqua, volume, superficie.
- **8.3 Spessore minimo ASME B31.3:** t = P·D/2(SEW + PY) con S dalla tabella A-1, Y, E, sovraspessore e tolleranza; schedule minimo e pressione ammessa di ogni schedule.
- **8.4 Dilatazione termica:** allungamento libero di un tratto tra due temperature (acciaio al carbonio, inox austenitico, rame).
- **8.2 Rating delle flange ASME B16.5-2020:** gruppi 1.1, 1.2, 1.3, 1.9, 1.10, 1.15, 2.1, 2.2, 2.3, 2.8; da T la pressione massima di ogni classe, da P la temperatura massima, da entrambe la classe minima, con diagramma P–T. Limiti di temperatura del singolo materiale dalle note della norma.

### Modulo 09 · Aria umida
- Psicrometria ASHRAE 2017 (saturazione IAPWS) per calcolo richiesto: RH da T e rugiada; rugiada da T e RH; umidità specifica, bulbo umido, entalpia e umidità assoluta da T, RH e pressione, con diagramma psicrometrico e punto operativo. Pressione o altitudine.

### Altre sezioni della v1.0
- **3.2 / 4.2 / 5.2 Calcolo PQ / TQ** (acqua, ammoniaca e CO₂): da condizione d'ingresso, portata e duty termico (anche zero, flash adiabatico) la condizione d'uscita a pressione (PQ) o temperatura (TQ) nota: T o P, frazione di vapore, portate di vapore e liquido.
- **3.3 Miscela** (corrente 1 vapore, corrente 2 acqua liquida; unità di temperatura °C/°F/K e di portata kg/h, kg/s, t/h, lb/h): stato della miscela di due correnti o portata d'acqua per una temperatura finale (desurriscaldatore).
- **7.4 Acqua nel gas naturale:** contenuto d'acqua ⇄ punto di rugiada (Bukacek), con confronto con la specifica di rete (−5 °C a 70 barg).
