#!/usr/bin/env python3
"""Builds data/*.js (what the app loads) from source/*.json (what people and agents edit).

Run from the repo root:  python3 tools/build.py
Missing translations or lessons are allowed: the app then shows Italian only / provisional sections.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'source')
OUT = os.path.join(ROOT, 'data')
BANK = 'bank-2026-09-21.json'

# Short names for the 25 official chapters (the bank's full titles are shown on the chapter page).
CHAPTERS = {
    1: ('Definizioni stradali, veicoli e doveri del conducente', 'Определения, транспортные средства и обязанности водителя'),
    2: ('Segnali di pericolo', 'Предупреждающие знаки'),
    3: ('Segnali di divieto', 'Запрещающие знаки'),
    4: ('Segnali di obbligo', 'Предписывающие знаки'),
    5: ('Segnali di precedenza', 'Знаки приоритета'),
    6: ('Segnaletica orizzontale e segni sugli ostacoli', 'Дорожная разметка и обозначение препятствий'),
    7: ('Semafori e segnalazioni degli agenti', 'Светофоры и сигналы регулировщика'),
    8: ('Segnali di indicazione', 'Информационные знаки'),
    9: ('Segnali complementari, temporanei e di cantiere', 'Дополнительные, временные знаки и дорожные работы'),
    10: ('Pannelli integrativi', 'Таблички к знакам'),
    11: ('Velocità, pericolo e intralcio, passaggi a livello', 'Скорость, опасность и помехи, ж/д переезды'),
    12: ('Distanza di sicurezza', 'Безопасная дистанция'),
    13: ('Norme di circolazione, svolta, incroci e precedenza', 'Правила движения, повороты, перекрёстки и приоритет'),
    14: ('Esempi di precedenza agli incroci', 'Очерёдность проезда перекрёстков'),
    15: ('Sorpasso', 'Обгон'),
    16: ('Fermata, sosta, arresto e partenza', 'Остановка, стоянка, вынужденная остановка и трогание'),
    17: ('Autostrade, carico, trasporto persone e traino', 'Автомагистрали, груз, перевозка людей и буксировка'),
    18: ('Luci, dispositivi acustici, spie e simboli', 'Световые приборы, звуковой сигнал, индикаторы'),
    19: ('Cinture, seggiolini, casco e abbigliamento', 'Ремни, детские кресла, шлем и экипировка'),
    20: ('Patente, documenti, sanzioni e patente a punti', 'Права, документы, санкции и баллы'),
    21: ('Prevenire gli incidenti e comportamento in caso di incidente', 'Предотвращение ДТП и действия при аварии'),
    22: ('Condizioni fisiche, alcool, droga, farmaci, primo soccorso', 'Состояние водителя, алкоголь, наркотики, первая помощь'),
    23: ('Responsabilità e assicurazione', 'Ответственность и страхование'),
    24: ('Consumi, ambiente e inquinamento', 'Расход топлива, экология и загрязнение'),
    25: ('Veicolo, manutenzione, stabilità e prudenza', 'Устройство автомобиля, обслуживание и устойчивость'),
}
SIGN_CHAPTERS = set(range(2, 11))
PROVISIONAL_SUB_SIZE = 90


def load(name, default):
    path = os.path.join(SRC, name)
    if not os.path.exists(path):
        return default
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def norm(s):
    return re.sub(r'\s+', ' ', s.strip().lower())


def js(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))


def provisional_subs(ch):
    subs, cur, n = [], [], 0
    for q in ch['quesiti']:
        if cur and n + len(q['questions']) > PROVISIONAL_SUB_SIZE:
            subs.append(cur)
            cur, n = [], 0
        cur.append(q['id'])
        n += len(q['questions'])
    if cur:
        subs.append(cur)
    return [{'it': f'Parte {i + 1}', 'ru': f'Часть {i + 1}', 'quesiti': qs} for i, qs in enumerate(subs)]


def main():
    bank = load(BANK, None)
    if bank is None:
        sys.exit(f'missing source/{BANK}')
    ru_by_id = {str(k): v for k, v in load('ru.json', {}).items()}
    lessons = load('lessons.json', {'chapters': {}, 'quesiti': {}})
    glossary = load('glossary.json', [])

    # Translations are made once per unique Italian text; duplicates reuse them.
    ru_by_text = {}
    for c in bank['chapters']:
        for q in c['quesiti']:
            for s in q['questions']:
                if str(s['id']) in ru_by_id:
                    ru_by_text.setdefault(norm(s['q']), ru_by_id[str(s['id'])])

    chapters_js, rows_js, quesiti_js, lessons_js = [], [], {}, {}
    missing_ru = 0
    for c in bank['chapters']:
        cid = c['id']
        les = lessons['chapters'].get(str(cid))
        subs = les['subs'] if les else provisional_subs(c)
        sub_of = {}
        sub_meta = []
        for i, s in enumerate(subs, 1):
            sid = f'{cid}.{i}'
            for qid in s['quesiti']:
                if qid in sub_of:
                    sys.exit(f'quesito {qid} is in two subsections of chapter {cid}')
                sub_of[qid] = sid
            sub_meta.append({'id': sid, 'it': s['it'], 'ru': s['ru']})
            if s.get('blocks'):
                lessons_js[sid] = {'blocks': s['blocks']}
        rows = []
        for q in c['quesiti']:
            if q['id'] not in sub_of:
                sys.exit(f'quesito {q["id"]} of chapter {cid} is in no subsection')
            ex = lessons['quesiti'].get(str(q['id']))
            if ex:
                quesiti_js[q['id']] = [ex['it_title'], ex['ru_title'], ex['it'], ex['ru']]
            for s in q['questions']:
                ru = ru_by_text.get(norm(s['q']), '')
                missing_ru += not ru
                fig = s['figures'][0] if s['figures'] else 0
                rows.append([s['id'], sub_of[q['id']], s['q'], ru, 1 if s['answer'] else 0, fig, q['id']])
        it, ru = CHAPTERS[cid]
        chapters_js.append({'id': cid, 'kind': 'signs' if cid in SIGN_CHAPTERS else '', 'it': it, 'ru': ru,
                            'full': c['full_title'], 'subs': sub_meta})
        rows_js.append(f'PB.addQuestions({cid},{js(rows)});')

    head = "'use strict';\n// Generated by tools/build.py from source/. Do not edit by hand.\n"
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'chapters.js'), 'w', encoding='utf-8') as f:
        f.write(head + f'PB.BANK = {js({"date": "2026-09-21", "count": sum(len(q["questions"]) for c in bank["chapters"] for q in c["quesiti"])})};\n')
        f.write('PB.addChapters(' + json.dumps(chapters_js, ensure_ascii=False, indent=1) + ');\n')
    with open(os.path.join(OUT, 'bank.js'), 'w', encoding='utf-8') as f:
        f.write(head + '\n'.join(rows_js) + f'\nPB.addQuesiti({js(quesiti_js)});\n')
    with open(os.path.join(OUT, 'lessons.js'), 'w', encoding='utf-8') as f:
        f.write(head)
        by_ch = {}
        for sid, l in lessons_js.items():
            by_ch.setdefault(int(sid.split('.')[0]), {})[sid] = l
        for cid in sorted(by_ch):
            f.write(f'PB.addLesson({cid},{js(by_ch[cid])});\n')
        # Extra lessons outside the 25 chapters (exam format, rule changes since 2024); never used in quizzes.
        f.write(f'PB.info = {js(lessons.get("info", {}))};\n')
    with open(os.path.join(OUT, 'glossary.js'), 'w', encoding='utf-8') as f:
        f.write(head + f'PB.addGlossary({js([{"it": g["it"], "ru": g["ru"], "note": g.get("note", ""), "ch": g.get("ch", 0)} for g in glossary])});\n')

    total = sum(len(json.loads(r[r.index(',') + 1:-2])) for r in rows_js)
    print(f'{len(chapters_js)} chapters, {total} statements, {missing_ru} without Russian, '
          f'{len(quesiti_js)} quesito explanations, {len(lessons_js)} lessons, {len(glossary)} glossary terms')


if __name__ == '__main__':
    main()
