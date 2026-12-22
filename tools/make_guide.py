# 메인 포트폴리오의 디자인을 그대로 가져와 가이드 순서(첫 화면, 프로젝트 3칸, 소개, 연락)로 바꾼다.
import io, os, re, sys, shutil, json

SRC, OUT = sys.argv[1], sys.argv[2]
# 세 번째 값이 있으면 index.html과 site.css는 그 폴더에서 읽는다. 메인 사이트는 그대로 두고 가이드 버전만 바꿀 때 쓴다
PAGE = sys.argv[3] if len(sys.argv) > 3 else SRC
URL = "https://portfolio-2026-guide.vercel.app/"

# 1) 폴더 정리: .vercel 연결 정보만 남기고 새로 채운다
for name in os.listdir(OUT):
    if name in (".vercel", ".gitignore", ".env.local", ".vercelignore"): continue
    p = os.path.join(OUT, name)
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(OUT + "/assets/shots")
shutil.copytree(SRC + "/assets/logos", OUT + "/assets/logos")
for f in os.listdir(SRC + "/assets/shots"):
    if f.startswith(("hairline-", "napda-")): shutil.copy(SRC + "/assets/shots/" + f, OUT + "/assets/shots/" + f)
shutil.copy(PAGE + "/site.css", OUT + "/site.css"); shutil.copy(SRC + "/favicon.ico", OUT + "/favicon.ico")
# 최종 프로젝트 프로토타입: 바로비스/prototype 을 /barobis/ 로 넣는다. 배포된 곳에서는 내 PC의 백엔드를 찾지 않게 한다
PROTO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "바로비스", "prototype")
for f in os.listdir(PROTO + "/../shots"): shutil.copy(PROTO + "/../shots/" + f, OUT + "/assets/shots/" + f)
os.makedirs(OUT + "/barobis/samples")
for f in ("mock-receipt-1.png", "mock-receipt-2.png", "samples.js"): shutil.copy(PROTO + "/samples/" + f, OUT + "/barobis/samples/" + f)
b = io.open(PROTO + "/index.html", encoding="utf-8").read()
def brep(a, c):
    global b
    assert b.count(a) == 1, a[:40]
    b = b.replace(a, c)
brep("fetch(API + '/api/health', {signal: AbortSignal.timeout(1500)})", "(/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname) ? fetch(API + '/api/health', {signal: AbortSignal.timeout(1500)}) : Promise.reject())")
brep("'읽기 도구: 브라우저 안 Tesseract, 백엔드 꺼짐'", "'읽기 도구: 브라우저 안 Tesseract'")
brep("<title>바로비스 프로토타입</title>", '<title>바로비스 프로토타입, 강상윤</title>\n<meta name="robots" content="noindex">')
brep('<p class="proto-note"><span>', '<p class="proto-note"><a href="/#stage-barobis" style="color:#fff;text-decoration:underline">포트폴리오로 돌아가기</a><span>')
io.open(OUT + "/barobis/index.html", "w", encoding="utf-8", newline="").write(b)
io.open(OUT + "/vercel.json", "w", encoding="utf-8").write('{ "regions": ["icn1"], "cleanUrls": true }\n')

s = io.open(PAGE + "/index.html", encoding="utf-8").read()

def rep(a, b, count=1):
    global s
    assert s.count(a) == count, (s.count(a), a[:80])
    s = s.replace(a, b)

def resub(pat, b, flags=re.S):
    global s
    s, n = re.subn(pat, lambda m: b, s, count=1, flags=flags)
    assert n == 1, pat[:80]

# 2) 머리말
rep('content="믿을 수 있는 화면을 만드는 프론트엔드 개발자 강상윤의 포트폴리오. 냅다, FAIRS, Hairline Lab, 훅컷, 물가톡에서 왜 만들었고 무엇을 맡았는지 정리했습니다."',
    'content="프론트엔드 개발자 강상윤의 포트폴리오. 1차 Hairline Lab과 2차 냅다를 문제, 판단, 과정, 결과, 배운 점 순서로 정리했습니다."')
rep('content="믿을 수 있는 화면을 만듭니다. 냅다, FAIRS, Hairline Lab, 훅컷, 물가톡에서 왜 만들었고 무엇을 맡았는지 정리했습니다."',
    'content="1차 Hairline Lab과 2차 냅다를 문제, 판단, 과정, 결과, 배운 점 순서로 정리했습니다."')
rep("https://portfolio-2026-mu-eight-37.vercel.app/", URL, 2)
resub(r'[ \t]*"telephone":"[^"\n]*",\n', '', flags=0)
rep('      "https://github.com/sykblue",\n      "https://www.linkedin.com/in/%EC%83%81%EC%9C%A4-%EA%B0%95-63304223b/"\n', '      "https://github.com/sykblue"\n')

# 3) 첫 화면: 이름, 직군, 한 줄 소개. 사진은 1차와 2차 프로젝트 화면
resub(r'\n\s*<a class="hero-link" href="https://www\.linkedin[^\n]*', '')
rep('data-goto="FAIRS"><img src="assets/shots/fairs-1-dashboard.jpg" alt="FAIRS 대시보드 화면"', 'data-goto="Hairline Lab"><img src="assets/shots/hairline-1-home.jpg" alt="Hairline Lab 내 대시보드 화면"')
rep('<img src="assets/shots/hairline-2-analysis.jpg" alt="Hairline Lab 분석 화면"', '<img src="assets/shots/hairline-3-simulation.jpg" alt="Hairline Lab 변화 미리보기 화면"')

# 대표 역량 3개: 첫 화면 바로 아래
strengths = '''
  <section class="band strengths" aria-label="대표 역량">
    <div class="inner">
      <ul class="strength-list">
        <li><h3>분석 결과를 화면으로</h3><p>AI가 사진을 관찰한 결과를 리포트 화면으로 정리하고, 원본과 변화 모습을 좌우로 밀어 비교하는 슬라이더를 만들었습니다.</p><small>근거 <a href="#case-hairline">1차 Hairline Lab</a></small></li>
        <li><h3>화면 밖까지 연결</h3><p>사진에서 머리카락 영역을 찾는 Flask 서버를 만들고, 화면과 테스트, 배포까지 혼자 했습니다.</p><small>근거 <a href="#case-hairline">1차 Hairline Lab</a></small></li>
        <li><h3>확인한 뒤 배포</h3><p>문법 검사, 타입 검사, 빌드를 통과한 코드만 운영 사이트에 반영되게 했습니다.</p><small>근거 <a href="#case-napda">2차 냅다</a></small></li>
      </ul>
    </div>
  </section>
'''
rep('  </header>\n\n  <main id="main">', '  </header>\n\n  <main id="main">' + strengths)

# 4) 프로젝트 데이터: 1차 Hairline Lab, 2차 냅다만 남기고 케이스를 가이드 순서로 다시 쓴다
i0 = s.index("    const projects = [")
i1 = s.index("    ];", i0)
data = s[i0:i1]
def block(title, nxt):
    a = data.index('title: "%s"' % title); a = data.rindex("{", 0, a)
    if nxt:
        b = data.index('title: "%s"' % nxt); b = data.rindex("{", 0, b)
        return data[a:b].rstrip().rstrip(",")
    return data[a:].rstrip().rstrip(",")
napda = block("냅다", "FAIRS")
hair = block("Hairline Lab", "훅컷")

def set_case(blk, key, order, sections, links):
    a = blk.index("sections: ["); b = blk.index("links: [", a); c = blk.index("]", blk.index("links: [", a)) + 1
    js = "sections: [\n" + ",\n".join("            {h: %s, items: %s}" % (json.dumps(h, ensure_ascii=False), json.dumps(items, ensure_ascii=False)) for h, items in sections) + "\n          ],\n          "
    lk = "links: [" + ",".join('{href:%s, label:%s}' % (json.dumps(h), json.dumps(l, ensure_ascii=False)) for h, l in links) + "]"
    blk = blk[:a] + js + lk + blk[c:]
    return blk.replace('title: "', 'key: "%s",\n        order: "%s",\n        title: "' % (key, order), 1)

hair = set_case(hair, "hairline", "1차 프로젝트", [
  ("1. 문제", [
    "헤어라인이 신경 쓰여 사진을 찍어도, 그 사진에서 무엇을 봐야 하는지 알기 어렵습니다. 얼굴이 나온 사진을 외부 서비스로 보내는 것도 부담입니다.",
    "그래서 병을 진단하는 도구가 아니라, 사진에 보이는 것을 관찰하고 기록하는 도구로 범위를 정했습니다."]),
  ("2. 내 역할과 판단", [
    "화면, Flask 서버, 사진 처리, 테스트, 배포를 혼자 했습니다.",
    "진단처럼 보이는 확률, 중증도, 진행 예측은 만들지 않았습니다. 검증하지 않은 숫자를 사용자에게 보여 주면 안 된다고 판단했습니다.",
    "사진은 사용자가 동의한 뒤에만 외부 AI인 Gemini로 보냅니다. 보내기 전에 촬영 위치처럼 사진 파일에 함께 저장된 정보를 지웁니다.",
    "서버는 Python으로 만드는 Flask로 정했습니다. 사진에서 머리카락 영역을 찾는 MediaPipe와 OpenCV가 Python 라이브러리이기 때문입니다.",
    "직접 학습시킨 두피 참고 모델은 전체 정확도가 65.8%였습니다. 모든 사진을 경증이라고만 답해도 나오는 74.1%보다 낮아서, 기본으로 꺼 두고 진단 근거로 쓰지 않았습니다."]),
  ("3. 과정, AI가 한 것", [
    "Claude Code가 화면, Flask 서버, 테스트 코드를 작성했습니다.",
    "하루 동안 한 일과 막힌 점을 데일리 스크럼 기록으로 정리했습니다."]),
  ("3. 과정, 내가 결정한 것", [
    "무엇을 만들고 무엇을 만들지 않을지를 규칙 문서로 먼저 정했습니다.",
    "테스트와 실제 서버 확인을 통과한 코드만 받아들였습니다.",
    "확인하지 못한 것은 확인하지 못했다고 기록에 남겼습니다."]),
  ("3. 과정, 어떻게 만들었나", [
    "머리카락 영역은 MediaPipe 모델로 찾고, 잘못 잡힌 작은 조각은 OpenCV로 걸러 가장 큰 덩어리만 남겼습니다.",
    "변화 미리보기는 주변 피부색으로 그 영역을 채우고 경계를 흐리게 해서 자연스럽게 보이게 했습니다.",
    "분석은 응답까지 시간이 걸려서, 제한 시간이 지나면 요청을 자동으로 취소하게 했습니다. 기다리는 동안에는 로딩 화면을 보여 주고 버튼과 입력을 잠가 같은 요청이 두 번 가지 않게 했습니다.",
    "사진은 서버에 올리기 전에 브라우저에서 형식, 용량, 해상도를 먼저 검사합니다.",
    "인터넷 주소로 누구나 열 수 있게 Vercel에 올렸습니다."]),
  ("4. 결과", [
    "자동 테스트가 첫날 117개에서 2026-12-21 기준 383개로 늘었습니다. Python 229개와 Node 154개입니다.",
    "가입부터 사진 분석, 변화 미리보기, 다시 로그인까지 사용자 흐름 11가지를 Playwright 자동 테스트로 확인합니다. 코드를 올릴 때마다 GitHub Actions에서 돌아갑니다.",
    "배포한 사이트에서 가입과 로그인, 사진 분석, 리포트 저장을 쓸 수 있습니다."]),
  ("5. 배운 점", [
    "AI에게 주는 지시문을 다섯 번 고쳤지만, 버전마다 결과가 얼마나 달라졌는지는 실제 사진으로 비교하지 못했습니다. 다음에는 고치기 전에 비교할 사진과 기준부터 정하겠습니다.",
    "모델 성능은 전체 정확도 하나만 보면 좋아 보일 수 있습니다. 아무 판단도 하지 않는 경우의 점수와 먼저 비교해야 한다는 것을 배웠습니다.",
    "탈모 진단 정확도를 측정한 프로젝트가 아닙니다. 실제 휴대폰과 카메라에서의 확인도 남아 있습니다."]),
], [("https://pr-1-jmuk.vercel.app/", "사이트"), ("https://github.com/sykblue/PR1", "GitHub")])

napda = set_case(napda, "napda", "2차 프로젝트", [
  ("1. 문제", [
    "숏폼 광고는 첫 몇 초가 광고처럼 느껴지면 시청자가 바로 넘깁니다. 직접 광고를 만드는 셀러와 소상공인은 관심을 끄는 첫 장면을 꾸준히 기획할 시간과 비용, 제작 역량이 부족합니다.",
    "제가 맡은 C유형 훅에는 문제가 하나 더 있었습니다. 영상 AI에 글만 주면 첫 장면의 구도가 만들 때마다 달라졌습니다."]),
  ("2. 내 역할과 판단", [
    "제품을 직접 보여 주는 C유형 훅 영상 제작, 화면과 서버 연결, 프론트 자동 검사와 배포 구성, 저장소 구조 정리를 맡았습니다.",
    "구도를 글로 설명하는 대신, 3D 도구인 Blender로 구도만 잡은 이미지를 먼저 만들었습니다. 그 이미지를 이미지 AI로 실사처럼 바꾸고, 영상이 그 이미지에서 시작하게 해서 구도를 고정했습니다.",
    "프론트엔드와 백엔드가 같은 API 명세 파일을 보도록 저장소 하나를 frontend, backend, contracts 폴더로 나눴습니다. API 명세는 화면과 서버가 주고받는 데이터의 약속을 적은 문서입니다.",
    "파일 258개를 옮기는 작업은 기능 수정과 섞지 않고 따로 커밋했습니다. 문제가 생기면 되돌리기 쉽게 하기 위해서입니다.",
    "AI 모델은 부를 때마다 비용이 듭니다. 이미 만든 더 긴 영상이 있으면 새로 만들지 않고 앞부분을 쓰게 했습니다.",
    "다른 팀원의 기능과 겹치는 부분에서는 동작을 바꾸지 않았습니다. 대신 제 기능이 쓰이지 않았다는 사실이 기록에 남게 했습니다."]),
  ("3. 과정, AI가 한 것", [
    "Claude Code가 C유형 훅을 만드는 Python 코드와 테스트를 작성했습니다.",
    "자동 검사 설정 파일과 폴더 이동 작업을 작성했습니다."]),
  ("3. 과정, 내가 결정한 것", [
    "AI가 손댈 범위를 C유형 폴더 하나로 한정했습니다.",
    "API 키는 환경 변수로만 읽고 코드와 기록에 남기지 않게 했습니다.",
    "팀원이 제기한 문제는 사실인지 코드로 먼저 확인한 뒤에 고쳤습니다.",
    "맡길 때마다 목표, 맡긴 내용, 결과, 검증, 확인하지 못한 것을 위임 로그에 적었습니다."]),
  ("3. 과정, 어떻게 만들었나", [
    "화면을 서버에 연결할 때 요청 코드를 손으로 쓰지 않고, API 명세에서 Orval이라는 도구로 자동 생성한 코드를 썼습니다.",
    "영상 생성처럼 오래 걸리는 작업은 5초마다 진행 상태를 확인하고, 끝나거나 실패하면 확인을 멈추게 했습니다.",
    "영상 파일은 용량이 커서 서버를 거치지 않습니다. 서버가 발급한 업로드용 임시 주소로 브라우저가 저장소에 바로 올립니다.",
    "코드를 올리면 GitHub Actions가 문법 검사, 타입 검사, 빌드를 자동으로 돌립니다. 셋을 모두 통과한 코드만 운영 사이트에 반영됩니다."]),
  ("4. 결과", [
    "2026-11-24부터 11-30까지 제 작업 묶음인 PR 7건이 병합됐고, main 브랜치 기준 커밋은 20건입니다.",
    "기능 수정 없이 파일 258개를 옮겨 저장소 구조를 정리했습니다.",
    "C유형 훅을 처음부터 끝까지 만드는 과정을 실제 AI 모델로 돌려 녹화하고, 팀 대시보드의 해당 항목을 통과로 바꿨습니다."]),
  ("5. 배운 점", [
    "영상 AI에 글만 주면 구도를 통제할 수 없습니다. 거친 3D 이미지 한 장을 첫 장면 구도로 주는 것이 지시문을 길게 쓰는 것보다 훨씬 안정적이었습니다.",
    "큰 폴더 이동은 이동만 하는 커밋으로 나눠야 검토와 되돌리기가 쉽습니다. 다음부터는 이동 직후의 테스트 결과도 커밋 설명에 남기겠습니다.",
    "다른 사람의 기능과 만나는 지점에서는 내 기능이 조용히 꺼지는 경우를 먼저 찾아 기록으로 남겨야 합니다."]),
], [("https://napda.vercel.app/", "사이트"), ("https://github.com/muzuksazo/nepda.official/pull/62", "GitHub PR 62번")])
# 냅다 케이스 설명의 어려운 말 풀기
napda = napda.replace('role: "제품을 직접 보여 주는 C유형 훅 제작, 화면과 API 연결, 저장소 구조 정리, 프론트 CI/CD 구성"', 'role: "제품을 직접 보여 주는 C유형 훅 영상 제작, 화면과 서버 연결, 프론트 자동 검사와 배포 구성, 저장소 구조 정리"')
assert "자동 검사와 배포 구성" in napda


# 최종 프로젝트 바로비스: 프로토타입 단계라는 것을 칸과 케이스에 적는다
BARO = """{
        key: "barobis",
        order: "최종 프로젝트, 프로토타입 단계",
        title: "바로비스",
        weights: [{lv:"핵심", name:"JavaScript", why:"영수증 올리기부터 확인, 비교 결과까지 세 단계 화면을 만들었습니다."}, {lv:"핵심", name:"Tesseract.js", why:"사진을 서버로 보내지 않고 브라우저 안에서 글자를 읽습니다."}, {lv:"보조", name:"Flask, OpenCV", why:"내 PC에서만 켜는 읽기 서버입니다. 사진을 다듬고 RapidOCR로 읽습니다. 배포한 사이트에는 연결하지 않았습니다."}],
        mine: "기획, 화면, 영수증 읽기 시험을 혼자",
        pick: [0, 2, 3],
        phases: [{t:"문제 정의", d:"장을 보고 나서도 싸게 샀는지 비싸게 샀는지 알 방법이 없습니다. 가계부는 얼마를 썼는지만 알려 주고, 그 가격이 적당했는지는 알려 주지 않습니다."}, {t:"해결 과정", d:"영수증을 찍으면 품목과 가격을 읽어 평균 시세와 비교하게 했습니다. 틀리게 읽은 품목으로 비교하면 결과 전체를 믿을 수 없어서, 읽은 내용을 사용자가 확인하고 고치는 단계를 가운데에 두었습니다."}, {t:"지금 되는 것", d:"모의 영수증을 올리면 품목과 가격을 읽고, 확인을 거쳐 품목별 차이를 막대로 보여 줍니다. 평균 가격은 아직 예시 값이고, 실제 영수증 사진으로는 정확도를 재지 않았습니다."}],
        shots: [{src:"assets/shots/barobis-1-start.jpg", t:"시작 화면", d:"영수증 사진을 올리거나 모의 영수증으로 해 볼 수 있습니다"}, {src:"assets/shots/barobis-2-reading.jpg", t:"읽는 중", d:"올린 영수증을 옆에 두고 글자를 읽습니다"}, {src:"assets/shots/barobis-3-check.jpg", t:"읽은 내용 확인", d:"품목, 양, 가격을 보여 주고 틀린 곳을 바로 고치게 합니다"}, {src:"assets/shots/barobis-4-result.jpg", t:"비교 결과", d:"품목마다 평균보다 얼마나 비싸고 쌌는지 막대로 보여 줍니다"}, {src:"assets/shots/barobis-5-history.jpg", t:"지난 장보기", d:"장보기마다 평균과의 차이를 모아 봅니다"}],
        type: "personal",
        platform: "web",
        stack: ["JavaScript","Tesseract.js","Flask","OpenCV"],
        image: "assets/shots/barobis-1-start.jpg",
        link: "/barobis/",
        linkText: "프로토타입 열어 보기",
        achievements: "장 본 영수증을 찍으면 품목별로 평균 시세와 비교해 주는 서비스입니다. 지금은 기획 단계의 프로토타입이고, 4차 프로젝트에서 완성합니다.",
        features: "개인 프로젝트입니다. 2026년 12월에 프로토타입을 만들었고, 2027년 1월 4차 프로젝트에서 완성합니다.",
        case: {
          subtitle: "개인 프로젝트, 프로토타입 단계",
          brief: "장 본 영수증을 찍으면 품목과 가격을 읽어, 이번 장보기가 평균 시세보다 얼마나 비쌌는지 보여 주는 서비스입니다. 완성한 서비스가 아니라 화면 흐름과 영수증 읽기를 먼저 시험해 본 프로토타입입니다.",
          role: "기획, 화면, 영수증 읽기 시험을 혼자 했습니다.",
          sections: [
            {h: "1. 문제", items: ["장을 보고 나서도 싸게 샀는지 비싸게 샀는지 알 방법이 없습니다. 가계부는 얼마를 썼는지만 알려 주고, 그 가격이 적당했는지는 알려 주지 않습니다.", "품목별 평균 시세는 공공데이터로 공개되어 있지만, 장 본 사람이 품목마다 직접 찾아 비교하기는 번거롭습니다."]},
            {h: "2. 내 역할과 판단", items: ["비교 대상은 시세 자료가 있는 채소와 과일로 좁혔습니다. 과자나 음료 같은 가공식품은 시세 자료가 없어 뺐습니다.", "영수증 원본 사진은 저장하지 않기로 했습니다. 카드 번호 일부와 매장 정보가 찍혀 있기 때문입니다. 품목과 가격만 남깁니다.", "읽은 결과는 반드시 사용자가 확인하고 고칠 수 있게 했습니다. 틀리게 읽은 품목으로 비교하면 결과 전체를 믿을 수 없습니다."]},
            {h: "3. 과정, 지금까지 만든 것", items: ["영수증 올리기, 읽은 내용 확인, 비교 결과로 이어지는 세 단계 화면을 만들었습니다.", "배포한 프로토타입은 사진을 서버로 보내지 않고 브라우저 안에서 Tesseract.js로 글자를 읽습니다.", "내 PC에서만 켜는 읽기 서버도 만들었습니다. 사진의 그림자와 기울기를 OpenCV로 다듬고 RapidOCR로 읽은 뒤, 영수증에 적힌 이름을 시세 품목에 맞춥니다. 사용자가 고친 이름은 저장해 두고 다음부터 먼저 씁니다."]},
            {h: "4. 결과, 지금 되는 것과 안 되는 것", items: ["모의 영수증 두 장으로 올리기부터 비교 결과까지 이어서 해 볼 수 있습니다.", "평균 가격은 예시 값입니다. 공공데이터 시세는 아직 연결하지 않았습니다.", "시험에 쓴 그림은 실제 영수증이 아니라 마트 영수증 형식을 흉내 내 만든 그림입니다. 실제 영수증 사진으로는 정확도를 재지 않았습니다.", "로그인과 저장은 없습니다. 지난 장보기 화면의 기록은 예시이고 창을 닫으면 사라집니다."]},
            {h: "5. 다음에 할 것", items: ["화면 전체를 Next.js와 TypeScript로 다시 만듭니다.", "가장 어려운 품목 읽기부터 시험합니다. 영수증의 깐마늘 300g을 시세 자료의 마늘과 잇는 일입니다.", "영수증 20장으로 품목 읽기 정확도를 재고, 직접 써 본 사람 3명에서 5명의 반응을 받습니다."]}
          ],
          links: [{href:"/barobis/", label:"프로토타입"}]
        }
      }"""
s = s[:i0] + "    const projects = [\n      " + hair + ",\n      " + napda + ",\n      " + BARO + "\n" + s[i1:]

# 프로젝트 판: 몇 차 프로젝트인지 표시하고, 세 번째 칸은 준비 중
rep("const tones = ['parchment','dark','light','parchment','dark'];", "const tones = ['parchment','dark','light'];")
rep('<div class="stage-copy"><h3>${p.title}</h3>', '<div class="stage-copy"><p class="stage-order">${p.order}</p><h3>${p.title}</h3>')
rep("return `<article class=\"stage tile-", "return `<article id=\"stage-${p.key}\" class=\"stage tile-")
# 세 번째 칸도 같은 틀로 그린다(바로비스)

rep("      secs.splice(at < 0 ? secs.length : at, 0, {html:block('성과', `<p>${p.phases[2].d}</p>`)});\n", "")
rep("el.sections.innerHTML = block('문제 정의', `<p>${p.phases[0].d}</p>`) + block('왜 이렇게 만들었나', `<p>${p.phases[1].d}</p>`) + secs.map(s=>s.html).join('') + weights + gallery;", "el.sections.innerHTML = secs.map(s=>s.html).join('') + weights + gallery.replace('<h4>화면</h4>', '<h4>화면 모음</h4>');")
# 자세히 보기: 주소로도 열리게 하고(#case-hairline, #case-napda), 제목을 가이드 순서에 맞춘다
rep('<h4>맡은 일</h4><p id="case-role"></p>', '<p id="case-role" hidden></p>')
rep('      <div id="case-links"></div>', '      <section class="case-block case-linkblock"><h4>6. 링크</h4><div id="case-links"></div></section>')
a = "    function openCase(p){"
rep(a, "    let caseFromHash = false;\n" + a + "\n      if(p.key && location.hash !== '#case-' + p.key){ history.replaceState(null, '', '#case-' + p.key); }")
a = "    function closeCase(){"
rep(a, a + "\n      if(location.hash.indexOf('#case-') === 0){ history.replaceState(null, '', location.pathname); }")
rep("  // ---------- 등장 움직임 ----------",
    "  // ---------- 케이스 주소: #case-hairline, #case-napda 로 들어오면 그 케이스를 연다 ----------\n"
    "  function openCaseFromHash(){\n"
    "    const m = location.hash.match(/^#case-(\\w+)$/); if(!m) return;\n"
    "    const p = projects.find(x=>x.key === m[1]); if(!p) return;\n"
    "    const st = document.getElementById('stage-' + p.key); if(st) window.scrollTo({top: st.getBoundingClientRect().top + scrollY - 44, behavior:'instant'});\n"
    "    openCase(p);\n"
    "  }\n"
    "  addEventListener('hashchange', openCaseFromHash);\n"
    "  addEventListener('load', ()=>setTimeout(openCaseFromHash, 60));\n\n"
    "  // ---------- 등장 움직임 ----------")

# 5) 소개: 1차, 2차 프로젝트 기준으로
resub(r'<p>KT 에이블스쿨, KT CS, 원티드 취업캠프 2기를 거치며.*?</p>\s*<p>화면만 만들지는 않았습니다\..*?</p>',
      '<p>KT 에이블스쿨, KT CS, 원티드 취업캠프 2기를 거치며 프론트엔드 개발을 이어 왔습니다. 최근 팀 프로젝트 <a href="#case-napda">냅다</a>에서는 화면을 서버에 연결하고 프론트 배포를 자동화했습니다.</p>\n            <p>화면에 필요한 뒤쪽 일도 함께 했습니다. <a href="#case-hairline">Hairline Lab</a>에서는 Flask 서버와 사진 처리, 테스트까지 만들었습니다.</p>')
rep('<small>FAIRS: TF-IDF와 SVM, LightGBM 판별 결과를 FastAPI로 받아 화면과 연동</small>', '<small>냅다: API 명세에서 자동 생성한 코드로 화면과 서버 연결</small>')

# 6) 기술: 이력서의 보유 기술과 같게
resub(r'<dt>서버와 데이터</dt>\s*<dd><div class="tech-list">(.*?)</div>\s*<p class="skill-note">.*?</p></dd>', '__SERVER__')
rep('__SERVER__', '<dt>서버</dt>\n          <dd><div class="tech-list"><span class="tech"><img src="assets/logos/python.svg" alt="" width="16" height="16" loading="lazy">Python</span><span class="tech"><img src="assets/logos/flask.svg" alt="" width="16" height="16" loading="lazy">Flask</span></div>\n          <p class="skill-note">Hairline Lab의 서버를 Flask로 만들었습니다.</p></dd>')
rep('<p class="skill-note">냅다와 FAIRS에서 썼고, 계속 공부하고 있습니다.</p>', '<p class="skill-note">냅다에서 썼고, 계속 공부하고 있습니다.</p>')

# 7) 연락: 이메일과 GitHub만
resub(r'\n\s*<div><dt[^\n]*?전화</dt>[^\n]*', '')
resub(r'\n\s*<div><dt[^\n]*?LinkedIn</dt>[^\n]*', '')
rep('<p>© 2026 강상윤</p>', '<p>© 2026 강상윤. 3차 프로젝트 가이드 순서로 정리한 버전입니다. <a href="https://portfolio-2026-mu-eight-37.vercel.app/">다른 프로젝트까지 담은 전체 포트폴리오</a></p>')

assert "FAIRS" not in s.split("<body>")[1].split("const projects")[0], "본문에 FAIRS가 남음"
assert "010-" not in s and "linkedin" not in s.lower()
io.open(OUT + "/index.html", "w", encoding="utf-8", newline="").write(s)

# 8) 스타일 추가
css = io.open(OUT + "/site.css", encoding="utf-8").read()
css += """
/* 가이드 기준 버전에서 더한 것: 대표 역량 3개, 프로젝트 차수 표시, 최종 프로젝트 칸 */
.strengths{padding:0 0 var(--section)}
.strength-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px 48px;padding-top:32px;border-top:1px solid var(--hairline)}
.strength-list h3{font-size:21px;line-height:1.3}
.strength-list p{margin-top:6px;font-size:15px;color:var(--ink-80)}
.strength-list small{display:block;margin-top:10px;font-size:13px;color:var(--ink-48)}
.stage-order{margin-bottom:4px;font-size:14px;line-height:1.43;color:var(--ink-48)}
.tile-dark .stage-order{color:var(--body-muted)}
.soon h3{font-size:40px;line-height:1.1}
.soon .tile-lead{margin-top:8px;max-width:640px;font-size:19px;line-height:1.5;color:var(--ink-80)}
.soon-link{margin-top:24px}
.case-linkblock #case-links{margin-top:8px}
.notfound{min-height:calc(100vh - var(--nav-h));display:flex;align-items:center}
.notfound h1{font-size:clamp(32px,5vw,56px);line-height:1.1}
.notfound p{margin-top:12px;color:var(--ink-80)}
.notfound .hero-links{margin-top:24px}
@media(max-width:833px){
  .strength-list{grid-template-columns:minmax(0,1fr);gap:0}
  .strength-list li + li{margin-top:18px;padding-top:18px;border-top:1px solid var(--hairline)}
  .soon h3{font-size:28px}
}
"""
io.open(OUT + "/site.css", "w", encoding="utf-8", newline="").write(css)

# 9) 없는 주소 안내
io.open(OUT + "/404.html", "w", encoding="utf-8", newline="").write("""<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>페이지를 찾을 수 없습니다, 강상윤 포트폴리오</title>
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css">
  <link rel="stylesheet" href="/site.css">
</head>
<body>
  <nav class="site-nav" aria-label="주요 메뉴"><div class="inner"><a class="wordmark" href="/" lang="en">Sangyun Kang</a></div></nav>
  <main class="notfound"><div class="inner">
    <h1>찾는 페이지가 없습니다.</h1>
    <p>주소가 바뀌었거나 잘못 입력되었습니다. 아래에서 다시 시작해 주세요.</p>
    <p class="hero-links"><a class="btn" href="/">첫 화면으로</a><a class="hero-link" href="/#case-hairline">Hairline Lab 케이스</a><a class="hero-link" href="/#case-napda">냅다 케이스</a></p>
  </div></main>
</body>
</html>
""")
print("만든 파일:", sorted(os.listdir(OUT)))
