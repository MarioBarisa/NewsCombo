
# NewsCombo - Kratki Opis Funkcionalnosti

Aplikacija omogućava korisnicima personalizirano praćenje vijesti putem RSS feedova kroz sljedeće značajke:

- **Upravljanje feedovima:** Korisnici mogu dodati RSS feedove iz različitih izvora vijesti (portali, blogovi, tech news).
- **Tematske grupe:** Omogućuje organizaciju feedova u personalizirane kategorije (npr. "Tech", "HR vijesti", "Globalne vijesti", "Sport"....) Postoji nekoliko pre-generiranih feedova za korisnike ( OVO SE UGLAVNOM KORISTI ).
- **Osnovne informacije ->** korisnici imaju pristup:
  - Naslovu vijesti
  - Izvoru (RSS feed - link na originalni article)
  - Opisu i sadržaju članka
  - Datumu objave
  - Poveznici na originalni članak
  - Slici/thumbnail-u
  - Kategoriji kojoj pripada
- **Personalizacija sadržaja:** Korisnici aktivno oblikuju svoj feed:
  - Like/Dislike mehanizam na člancima
  - Automatsko učenje preferencija (JEDNOSTAVNI algoritam pamti teme koje korisnik preferira ( postepeno ih zaboravi kako bi pratio trenutno zanimanje  ))
  - Prilagođeni prikaz članaka prema personal scoreu ( korisnik ovo ne vidi ali ideja je da se članci koji če korisnika najviše zanimati pojave na vrhu )
  - Filtriranje neželjenih tema
- **AI Daily Spotlight:** Aplikacija dnevno generira:
  - Sažetak najvažnijih vijesti
  - AI-generirani pregled svih ( nekoliko ) -> top vijesti is svake kategorije ( news feed-a od korisnika )
  - Personalizirane preporuke članaka
- **Cross-device sync:** Sve postavke i preferencije sinkronizirane na svim uređajima
- **Dark/Light mode**
- **Dodatne značajke: AKO STIGNEM**
  - Real-time notifikacije o novim člancima ( o novim vijestima od izvora koje korisnik voli npr )
  - Napredna pretraga i filtriranje ( članaka i news izvora )
  - Export/Import pretplata 
  

## Prijava u dva koraka

U okruženju backenda postavi stabilan `JWT_SECRET` i zaseban `TOTP_KEY` od 64 heksadecimalna znaka. Lokalno ih možeš spremiti u `backend/.env`. Za svako okruženje generiraj vlastiti ključ naredbom `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

Sve instance istog backenda trebaju isti ključ. Spremi sigurnosnu kopiju izvan repozitorija. Bez izvornog ključa backend ne može dešifrirati postojeće TOTP tajne. Nakon postavljanja ponovno pokreni backend.

U profilu skeniraj QR kod ili kopiraj ručni ključ. Potvrdi šesteroznamenkastim kodom i spremi jednokratne kodove za oporavak. Uključivanje i isključivanje zaštite odjavljuje ostale sesije.
