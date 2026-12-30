"""Read-only workbook audit. Run with Python 3.10+, openpyxl and pypdf.
The pinned JSON contains signed inputs, PDF locations and reviewed Excel expressions.
Never regenerate it automatically from the workbook under test.
"""
import hashlib
import json
import logging
import math
import sys
from pathlib import Path
from functools import lru_cache
from urllib.request import urlopen

import openpyxl
import pypdf

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MODEL = ROOT / '04_Financial_Model/POPMART_Analysis.xlsx'
REPORT = HERE / 'validation_report.md'
logging.getLogger('pypdf').setLevel(logging.ERROR)
COLS = 'BCDEFGH'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def audit(online=False):
    baseline = json.loads((HERE / 'audit_baseline.json').read_text(encoding='utf8'))
    book = openpyxl.load_workbook(MODEL)
    cache = openpyxl.load_workbook(MODEL, data_only=True)
    register = openpyxl.load_workbook(ROOT / '02_Sources/Source_Register.xlsx').active
    records = list(register.values)[4:]
    require(len(records) == len(baseline['register']), 'Register length')
    docs = {}
    for n, row in enumerate(records, 1):
        require(list(row) == baseline['register'][n-1], f'Register row {n+4}')
        mirror = [row[x] for x in (0,2,3,4,5,7,8,10)]
        require(mirror == [c.value for c in book['01_Sources'][n+3]], f'01_Sources row {n+3}')
        path = ROOT / row[9]
        binary = path.read_bytes()
        require(hashlib.sha256(binary).hexdigest() == baseline['files'][row[0]], row[0]+' file mismatch')
        if online:
            with urlopen(row[8], timeout=60) as response:
                require(binary == response.read(), row[0]+' HKEX bytes differ')
        docs[n] = pypdf.PdfReader(path)

    @lru_cache(None)
    def page(n, p):
        return docs[n].pages[p-1].extract_text()

    formulas = {}
    for sheet in book:
        for row in sheet:
            for cell in row:
                key = f'{sheet.title}!{cell.coordinate}'
                if cell.data_type == 'f':
                    formulas[key] = cell.value
                elif sheet.title[:2] in ('02','03','04') and cell.value is not None:
                    require(key in baseline['cells'] or key in baseline['headers'], 'Unexpected input '+key)
    for key in set(formulas) | set(baseline['formulas']):
        require(formulas.get(key) == baseline['formulas'].get(key), 'Formula changed '+key)
    for key, value in baseline['headers'].items():
        sheet, addr = key.split('!')
        require(book[sheet][addr].value == value, 'Label or source changed '+key)
    for key, (value, n, p) in baseline['cells'].items():
        sheet, addr = key.split('!')
        require(book[sheet][addr].value == value, 'Input mismatch '+key)
        if n == 8:
            token = value.replace(' to -','-')[1:]
        elif value == 0:
            token = '4,356,220 –'  # comparative dash, SRC-01, term deposits
        else:
            token = f'({-value:,})' if value < 0 else f'{value:,}'
        require(token in page(n,p), f'{key} absent from SRC-{n:02} PDF p{p}')

    tested = set()

    def expect(idx, addr, value):
        sheet = cache.worksheets[idx]
        key = f'{sheet.title}!{addr}'
        actual = sheet[addr].value
        if isinstance(value, (float,int)):
            ok = isinstance(actual, (float,int)) and math.isclose(actual,value,rel_tol=1e-12,abs_tol=1e-9)
        else:
            ok = actual == value or (value is None and actual == '')
        require(ok, f'{key} expected {value}, found {actual}')
        tested.add(key)

    def col(idx, c):
        return {x.row:x.value for x in book.worksheets[idx][c]}

    # Reconstruct totals independently, without reading Excel subtotal caches.
    geo = {}
    for j,c in enumerate('BCDE'):
        g = col(4,c)
        old = g[5]+g[6]
        new = sum(g[r] for r in range(13,17))
        foreign = new-g[13]
        stores = sum(g[r] for r in range(30,34))
        for r,v in {7:old,8:g[6]/old,17:new,18:foreign,19:foreign/new,34:stores}.items():
            expect(4,c+str(r),v)
            g[r]=v
        for t in range(4):
            require(g[13+t] == g[21+2*t]+g[22+2*t]+g[37+t],f'Channel mismatch {c} region {t}')
        geo[c]=g
    for r in [*range(13,20),*range(21,29),*range(30,35)]:
        x,y = geo['D'][r],geo['E'][r]
        expect(4,'F'+str(r),100*(y-x) if r==19 else y/x-1)

    for j,c in enumerate(COLS):
        f,ip = col(2,c),col(3,c)
        sales=f[6]
        if j<2:
            ip[17]=ip[26]+ip[27]
            ip[22]=ip[28]+ip[29]
            expect(3,c+'22',ip[22])
        if c in 'EG':
            ip[17]=ip[30]-ip[12 if c=='E' else 13]
        if c in 'BCEG':
            expect(3,c+'17',ip[17])
        named=sorted([ip[r] for r in range(6,17) if ip[r] is not None],reverse=True)
        artist=sum(named)+ip[17]
        total=artist+ip[20]+ip[22]
        for r,v in [(18,artist),(21,artist+ip[20]),(23,total)]:
            expect(3,c+str(r),v)
        for r in range(6,13):
            expect(5,c+str(r),None if ip[r] is None else ip[r]/sales)
        for r,x in [(15,named[0]),(16,sum(named[:3])),(17,artist)]:
            expect(5,c+str(r),x/sales)
        if c in 'CDEFH':
            prev=COLS[j-1]
            old=col(3,prev)
            base=col(2,prev)[6]
            for r in range(6,13):
                growth=None if old[r] is None or ip[r] is None else ip[r]/old[r]-1
                expect(5,c+str(r+14),growth)
            expect(5,c+'29',sales/base-1)
            for r,t in [(30,6),(31,12)]:
                value=None if old[t] is None or ip[t] is None or sales==base else (ip[t]-old[t])/(sales-base)
                expect(5,c+str(r),value)
            for r,excluded in [(32,[6]),(33,[12]),(34,[6,12])]:
                v=None
                if all(old[t] is not None and ip[t] is not None for t in excluded):
                    v=(sales-sum(ip[t] for t in excluded))/(base-sum(old[t] for t in excluded))-1
                expect(5,c+str(r),v)
        capex=-f[41]-f[42]
        fcf=f[40]-capex
        quality={6:f[8]/sales,7:-f[9]/sales,8:-f[10]/sales,9:f[14]/sales,10:f[19]/sales,
                 11:f[22]/sales,13:f[40],14:f[40]/f[19],15:capex,16:fcf,17:fcf/sales,
                 19:f[24]+f[25],20:f[33]+f[35],21:f[27],22:f[43],23:f[37]/f[31]}
        for r,v in quality.items():
            expect(6,c+str(r),v)
        diffs={7:sales+f[7]-f[8],8:sum(f[r] for r in range(8,14))-f[14],
               9:f[19]+f[21]-f[22],10:f[31]-f[37]-f[38],11:total-sales,
               15:38-sum(isinstance(f[r],int) for r in [*range(6,23),*range(24,39),*range(40,46)]),
               16:f[17]+f[18]-f[19],17:f[14]+f[15]+f[16]-f[17],19:fcf-f[40]-f[41]-f[42]}
        require(f[28]+f[30]==f[31] and f[34]+f[36]==f[37], 'Balance sheet components '+c)
        if j<4:
            diffs[12]=geo[c][7]-sales
        if j>=3:
            diffs[13]=geo[COLS[j-3]][17]-sales
            diffs[18]=0  # each of the four channel sums was checked above
        if j==3:
            diffs[14]=geo['E'][7]-geo['B'][17]
        if j>=5:
            ocf=f[48]+f[49]+f[50]
            expect(2,c+'51',ocf)
            diffs[20]=ocf-f[40]
        for r in range(7,21):
            if r in diffs:
                require(diffs[r]==0, f'Reconciliation {c}{r}: {diffs[r]}')
                expect(9,c+str(r),0)
            else:
                require(col(9,c)[r]=='n.a.', f'Inapplicable check {c}{r}')
    for r in range(7,21):
        expect(9,'I'+str(r),'PASS')
    expect(9,'B4','PASS')

    fin,ip=col(2,'F'),col(3,'F')
    rev,op=fin[6],fin[14]
    parts=[ip[6],ip[12],rev-ip[6]-ip[12]]
    for j,c in enumerate('BCDE'):
        drivers=col(7,COLS[j-1]) if j else dict.fromkeys(range(5,9),0)
        amounts=[x*(1+drivers[r]) for r,x in enumerate(parts,5)]
        margin=op/rev+drivers[8]
        income=sum(amounts)*margin
        for r,v in enumerate(amounts+[sum(amounts),sum(amounts)/rev-1,margin,income,income/op-1],5):
            if j or r not in (9,12):
                expect(8,c+str(r),v)
    decline=col(7,'B')[12]
    require(-1<=decline<=0,'Breakeven decline outside [-100%,0%]')
    expect(8,'A22',decline)
    for r in [16,17,18,19,20,22]:
        d=decline if r==22 else col(8,'A')[r]
        require(r==22 or d==-(r-15)/10,'Sensitivity step '+str(r))
        loss=d*ip[6]
        for c,v in zip('BCDE',[loss,rev-ip[6],-loss/(rev-ip[6]),(ip[6]+loss)/rev]):
            expect(8,c+str(r),v)
    require(tested==set(formulas),'Untested or unexpected formulas '+str(tested^set(formulas)))

    def result(s,addr):
        return cache.worksheets[s][addr].value
    lines=['# POP MART | Phase 1 validation','',
           f'**PASS** • {len(records)} archived PDFs • {len(baseline["cells"])} source inputs including Q3 ranges • {len(tested)} Excel formulas • 14 reconciliation rows.',
           '', '## Changes from 97dd062','',
           '- FY2023 cash in 02_Raw_Financials!D24 falls from 2,116,750 to 2,077,927 (SRC-03 PDF 4 and SRC-04 PDF 197).',
           '- FCF margin now uses row 16 instead of capex in row 15. FY2025 moves from 3.16% to 26.11%. FCF excludes lease principal repayments.',
           '- SRC-09 and SRC-10 fill interim balance sheet, turnover and cash flow gaps. Exact H1 2026 OCF is 3,637,324 versus the rounded 3,637,300. SRC-07 PDF 36 also reports both capex components.',
           '- FY2024 payables days are 61 in SRC-03 PDF 35 and SRC-05 PDF 39. SRC-09 PDF 30 uses 74 as the comparator. Keep 61 for annual analysis. The reason for the discrepancy is unresolved.',
           '- Preserve FY2024 Zsiga and Twinkle and H1 2025 HACIPUPU and Zsiga by removing each additional named line from the applicable other-IP bucket. Do not interpret blank cells as zero or a launch date.',
           '- Legacy and recast geographies reconcile at group level. Offline plus online excludes wholesale and others. Q3 ranges cannot identify IP performance.',
           '', '## Same-period comparisons','', '| Metric | H1 2025 | H1 2026 |','|---|---:|---:|']
    for label,s,r,fmt in [('Revenue',2,6,',d'),('Inventory days',2,43,'d'),('Operating cash flow',2,40,',d'),
                          ('Cash conversion',6,14,'.2%'),('FCF margin',6,17,'.2%'),('Largest named IP',5,15,'.2%'),('Top three named IPs',5,16,'.2%')]:
        lines.append(f'| {label} | {result(s,"G"+str(r)):{fmt}} | {result(s,"H"+str(r)):{fmt}} |')
    lines+=['','Amounts are RMB thousands. Higher cash taxes account arithmetically for 2,030,048 of the 2,340,149 OCF decline (SRC-10 PDF 70). This does not establish why payments changed.',
            '', '## Recomputed results','']
    for s,addr,label in [(5,'H29','Group YoY'),(5,'H20','THE MONSTERS YoY'),(5,'H26','Twinkle Twinkle YoY'),(5,'H31','Twinkle share of net growth'),(5,'H32','Ex-Monsters growth'),(5,'H33','Ex-Twinkle growth'),(5,'H34','Growth excluding both'),(4,'F26','Americas online growth'),(8,'D18','Other revenue growth needed at a 30% Monsters decline')]:
        lines.append(f'- {label} = {result(s,addr):.2%} ({cache.worksheets[s].title}!{addr})')
    lines+=['','## Reproduction and limits','',
            'Run `python3 05_Analysis/Validation/validate_phase1_model.py --online` with openpyxl and pypdf. Omit `--online` for pinned local PDFs. Recalculate and save after edits before testing.',
            'The JSON maps each input to [signed value, source number, one-based PDF page]. The script compares archive hashes, source registers, page tokens, reviewed formula text and cached outputs against independent Python arithmetic. Page-token checks alone cannot identify a period or label. The reviewed mapping fixes those. Changes to the approved baseline require fresh review.',
            'No Excel calculation engine runs inside this script. Blank formula outputs for unavailable IP pairs are expected. Scenarios are illustrative. The legacy Phase 1 generator predates this audit and must not overwrite the reviewed workbooks.']
    return '\n'.join(lines)+'\n'


if __name__=='__main__':
    try:
        report=audit(online="--online" in sys.argv)
    except Exception as exc:
        REPORT.write_text(f'# POP MART validation FAILED\n\n{exc}\n', encoding='utf8')
        raise
    REPORT.write_text(report,encoding='utf8')
    print(report)

