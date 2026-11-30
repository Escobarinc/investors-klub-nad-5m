# Investors Klub – klub nad 5M

Statický web (index.html, styles.css, script.js, assets/). Grafika vychází z tmavé verze webu Investors Club (křeslo, whisky, noční město).

Náhled: `.claude/launch.json` → `investors-klub-nad-5m` (port 8786).

## Žádost o přístup → lead v CRM

- Tlačítko „Požádat o privátní přístup“ otevře kartu s formulářem (jméno, telefon, e-mail, investiční kapitál, souhlas).
- Po odeslání se volá `clarixTrack.lead({...})` z měřicího kódu CRM `/api/t.js`.
  Formulář se v CRM jmenuje „Investors Klub nad 5M – Žádost o privátní přístup“, investiční kapitál je ve zprávě leadu.
- **Co je potřeba udělat:** v CRM (Nastavení → Weby a měření) přidat web a jeho klíč vložit
  v souboru `crm.js`: `const CRM = { origin: 'https://clarix-crm.onrender.com', key: 'SEM_KLÍČ' };`
  CRM drží u webu jednu doménu, proto se to dělá až s finální adresou webu.
- Bez klíče formulář funguje jako ukázka a nic neodesílá (v potvrzení je to napsané).
- Měřicí kód se načítá až při odeslání žádosti, ne při běžné návštěvě.

## Členská zóna (fáze F1) – přihlášení přes CRM

Ostré přihlášení členů přes CLARIX CRM, modul Kluby (club_id `pcc`, cookie `pcc_member`).

- Web volá CRM jen přes vlastní adresu `/crm-api/club/pcc/…`. Na Renderu u služby `investors-klub-nad-5m` je pravidlo Rewrite `/crm-api/*` → `https://clarix-crm.onrender.com/api/*`.
- `club.js` – veškerá komunikace s CRM (me, login, logout, invite, register, password/forgot|reset|change, profile). `MODE = 'crm'`; pro vývoj bez CRM `?klub=demo`.
- Stránky: `registrace.html?t=…` (odkaz z pozvánky), `zapomenute-heslo.html`, `nove-heslo.html?t=…`, `ucet.html` (Můj účet), `podminky-clenstvi.html` (zatím zástupný text), logika v `clen.js`.
- Dotazník (`dotaznik.html`) ukládá hotový profil do CRM, koncept zůstává v prohlížeči; `profil.html` čte profil z CRM. Klub, dotazník, profil a účet nepřihlášenému ukážou přihlášení.
- Schválení člena: v CRM na kartě leadu „Schválit do klubu“. Pozvánku posílá CRM ze schránky info@privatecapitalcircle.cz v Poště (dokud není nastavená, CRM nabídne odkaz ke zkopírování).
- API popis: repo CRM `NAVOD-KLUBY-API.md`.

## Podklady

`podklady/` – předlohy od uživatele, texty a odložené starší verze webu.
