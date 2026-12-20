# Shoku – si ta vendosësh në Netlify me demon me AI

Demoja me AI punon vetëm kur faqja vendoset me **GitHub** ose me **Netlify CLI**.
Me tërheqje të dosjes (drag & drop) faqja del, por demoja punon pa AI (me përgjigjet e gatshme).

## 1. Çelësi i AI-së
1. Hape console.anthropic.com dhe krijo llogari.
2. Te Billing shto pak kredit (p.sh. 5–10$) dhe vendos një kufi mujor shpenzimi (Limits).
3. Te API Keys krijo një çelës të ri. Mos ia dërgo askujt.

## 2. Faqja në GitHub
1. Krijo një repository të ri në github.com (p.sh. "shoku").
2. Shtyp "uploading an existing file" dhe tërhiq aty të gjitha skedarët e kësaj dosjeje, bashkë me dosjen `netlify`.
3. Shtyp "Commit changes".

## 3. Lidhja me Netlify
1. Në Netlify: Add new project > Import an existing project > GitHub > zgjidh "shoku".
2. Build command lëre bosh. Publish directory: `.` (pika). Shtyp Deploy.
3. Shko te Project configuration > Environment variables > Add a variable:
   - Key: `ANTHROPIC_API_KEY`
   - Value: çelësi yt
4. Te Deploys shtyp "Trigger deploy" > "Deploy project", që çelësi të merret parasysh.

## 4. Kontrolli
Hape faqen /demo/berber/. Nën bisedë duhet të shkruajë "Demo me AI · 5 nga 5 mesazhe të mbetura".
Nëse ky shënim nuk del pas mesazhit të parë, demoja po punon pa AI: kontrollo çelësin dhe bëj deploy përsëri.

## Kufijtë
- Çdo vizitor ka 5 mesazhe në ditë.
- Funksioni pranon maksimum 8 kërkesa për 3 minuta nga e njëjta IP.
- Kufiri mujor te Anthropic e mbron xhepin edhe nëse dikush abuzon.
