/* 07 Tools 数据。新增工具：在 TOOLS 里加一项，并把工具文件放到 <slug>/index.html。 */
window.TOOLS = [
  {
    slug: "lineart",
    name: "LineArt",
    ver: "v1.0",
    updated: "2026-12",
    tags: ["2D", "line art", "AI", "Seedream", "Nano Banana", "FLUX 3", "class"],
    meta: "online · your own API key",
    desc: {
      zh: "学生上传草稿和人物参考图，用自己的 API Key（即梦 / Nano Banana / FLUX 3.1）生成指定比例、指定风格的线稿。草稿不会被拉伸，Key 只存在本机浏览器。",
      en: "Students upload a sketch and character references and use their own API key (Jimeng / Nano Banana / FLUX 3.1) to get line art at a set ratio and style. The sketch is never stretched, and the key stays in the browser.",
      ko: "학생이 스케치와 인물 참고 이미지를 올리고 자기 API 키(지멍 / Nano Banana / FLUX 3.1)로 정한 비율과 스타일의 선화를 만듭니다. 스케치는 늘어나지 않고 키는 브라우저에만 저장됩니다."
    },
    features: {
      zh: ["接口三选一：即梦 Seedream、Nano Banana（Gemini）、FLUX 3.1，可切换模型", "草稿是第 1 张图，等比放进所选比例的白色画布，不拉伸不变形", "人物参考最多 3 张，另可加 1 张风格样板", "8 种线稿风格，提示词自动生成，也可手改", "只列出模型原生支持的比例和尺寸档，按原生尺寸出图；可叠草稿检查变形", "注意：图片会发送到你选的 AI 服务"],
      en: ["Pick an API: Jimeng Seedream, Nano Banana (Gemini) or FLUX 3.1, with model choice", "The sketch is image 1, placed on a white canvas at the chosen ratio, never stretched", "Up to 3 character references plus 1 optional style sample", "8 line-art styles with an auto prompt you can edit", "Only the ratios and size tiers each model supports natively, output at native size; overlay the sketch to check for warping", "Note: images are sent to the AI service you choose"],
      ko: ["API 선택: 지멍 Seedream, Nano Banana(Gemini), FLUX 3.1, 모델 선택 가능", "스케치가 1번 이미지이며 정한 비율의 흰 캔버스에 늘리지 않고 놓임", "인물 참고 최대 3장과 스타일 견본 1장", "선화 스타일 8종, 프롬프트 자동 생성·수정 가능", "모델이 기본 지원하는 비율과 크기만 표시하고 원래 크기로 출력, 스케치를 겹쳐 변형 확인", "주의: 이미지는 선택한 AI 서비스로 전송됩니다"]
    }
  },
  {
    slug: "sprite-align",
    name: "Sprite Align",
    ver: "v2.0",
    updated: "2026-11",
    tags: ["2D", "sprite", "AI cutout", "gif", "video", "blender", "unity", "godot"],
    desc: {
      zh: "把序列帧、精灵表、GIF 或视频逐帧对齐，用本地 AI 一键去背景或框选抠图，再导出成整齐的精灵表。",
      en: "Align image sequences, sprite sheets, GIFs or video frame by frame, remove backgrounds with on-device AI, then export a clean sprite sheet.",
      ko: "시퀀스·스프라이트 시트·GIF·영상을 프레임별로 정렬하고 로컬 AI로 배경을 지운 뒤 깔끔한 스프라이트 시트로 내보냅니다."
    },
    features: {
      zh: ["导入序列帧、精灵表、GIF、视频", "逐帧位移与轴点对齐", "AI 一键去背景（IS-Net）、框选 / 点选抠图（MobileSAM），可修边、擦除 / 恢复", "导出网格 / 横条 / 竖条，可设外边距、间距、轴点", "附带 TexturePacker JSON 与 Godot .tres", "内置 Blender / Unity / Godot 填写说明"],
      en: ["Import sequences, sprite sheets, GIFs and video", "Per-frame offset and pivot alignment", "AI background removal (IS-Net) and box / point cutout (MobileSAM), with edge cleanup and erase / restore brush", "Export as grid / row / column with margin, spacing and pivot", "Optional TexturePacker JSON and Godot .tres", "Built-in setup notes for Blender, Unity and Godot"],
      ko: ["시퀀스·스프라이트 시트·GIF·영상 가져오기", "프레임별 이동과 피벗 정렬", "AI 배경 제거(IS-Net)와 박스 / 점 누끼(MobileSAM), 가장자리 정리와 지우기 / 복원 브러시", "그리드 / 가로 / 세로 내보내기, 여백·간격·피벗 설정", "TexturePacker JSON과 Godot .tres 동시 출력", "Blender / Unity / Godot 설정 안내 내장"]
    }
  },
  {
    slug: "archuv",
    name: "ArchUV",
    ver: "v0.6",
    updated: "2026-11",
    tags: ["3D", "UV", "architecture", "xatlas", "blender", "unity", "godot"],
    noDownload: true,
    meta: "multi-file · offline after load",
    desc: {
      zh: "建筑模型的自动 UV 展开：接缝对齐（保相位）、平面投影、按构件切分，全部在浏览器本地完成；新 UV 不重叠，棋盘格大小一致。",
      en: "Automatic UV unwrapping for architectural models: phase-preserving seam alignment, planar projection and part-aware cuts, all in the browser. New UVs never overlap and keep a uniform texel density.",
      ko: "건축 모델용 자동 UV 언랩: 위상 유지 심 정렬, 평면 투영, 부재별 분할을 모두 브라우저에서 처리합니다. 새 UV는 겹치지 않고 텍셀 밀도가 균일합니다."
    },
    features: {
      zh: ["导入 OBJ / FBX / GLB，导出带新 UV 的模型", "接缝对齐（默认）、一般展开（xatlas）、六方向平面投影、语义 UV", "识别墙 / 窗 / 门 / 屋顶 / 柱，可点选修改类别", "墙圈一刀、柱身拉直、相同窗户叠放、线脚贴图条", "点选 3D 或 UV 互相高亮，UV 岛可拖动", "中 / EN / 한，明暗主题"],
      en: ["Import OBJ / FBX / GLB, export with new UVs", "Seam alignment (default), general unwrap (xatlas), 6-direction planar projection, semantic UV", "Recognises walls / windows / doors / roof / columns, editable by click", "Wall rings with one cut, straightened shafts, stacked identical windows, trim sheets", "Click 3D or UV to highlight the other; drag UV islands", "中 / EN / 한, light and dark themes"],
      ko: ["OBJ / FBX / GLB 가져오기, 새 UV 포함 내보내기", "심 정렬(기본), 일반 언랩(xatlas), 6방향 평면 투영, 시맨틱 UV", "벽 / 창 / 문 / 지붕 / 기둥 인식, 클릭으로 분류 수정", "벽 링 한 번 절단, 기둥 펴기, 같은 창문 겹치기, 트림 시트", "3D나 UV를 클릭하면 서로 강조, UV 아일랜드 드래그", "中 / EN / 한, 라이트 / 다크 테마"]
    }
  }
];

window.TOOLS_UI = {
  zh: {
    htmlLang: "zh-CN",
    title: "07 工具箱",
    alias: "STUDIO 7 · 离线小工具",
    lead: "做项目时顺手写的小工具。全部在浏览器本地运行，不上传任何文件；大多数工具是单个 HTML，下载后断网也能用。",
    statTools: "工具", statOffline: "本地运行", statUpload: "上传",
    open: "打开工具", download: "下载 .html", updated: "更新",
    readmeTitle: "说明",
    readme: ["所有工具都在你的浏览器里处理文件，不会传到任何服务器。", "大多数工具是一个独立的 HTML 文件，可以直接下载保存，离线打开；多文件的工具（如 ArchUV）在线打开即可。", "有问题或建议，欢迎通过主页的联系方式告诉我。"],
    home: "返回 STUDIO 7 主页",
    help: "命令：ls · open <工具> · 1-9 · readme · home · zh/en/ko · light/dark · clear",
    unknown: "未知命令：", opened: "已打开 ", lang: "语言",
    skip: "跳过 [ESC]", skipLabel: "跳过开场动画", boot: "启动动画",
    hint: "移动 = 点亮 · / = 输入命令"
  },
  en: {
    htmlLang: "en",
    title: "07 Tools",
    alias: "STUDIO 7 · Offline utilities",
    lead: "Small tools made along the way. Everything runs locally in your browser and nothing is uploaded. Most tools are a single HTML file you can download and use offline.",
    statTools: "tools", statOffline: "local", statUpload: "uploads",
    open: "Open tool", download: "Download .html", updated: "updated",
    readmeTitle: "Readme",
    readme: ["Every tool processes files inside your browser. Nothing is sent to a server.", "Most tools are one self-contained HTML file — download it and open it offline. Multi-file tools such as ArchUV are used online.", "Questions or ideas? Reach me through the contact details on the homepage."],
    home: "Back to STUDIO 7",
    help: "commands: ls · open <tool> · 1-9 · readme · home · zh/en/ko · light/dark · clear",
    unknown: "command not found: ", opened: "opened ", lang: "language",
    skip: "SKIP [ESC]", skipLabel: "Skip intro", boot: "Boot animation",
    hint: "move = light · / = command"
  },
  ko: {
    htmlLang: "ko",
    title: "07 도구",
    alias: "STUDIO 7 · 오프라인 도구",
    lead: "작업하면서 만든 작은 도구들입니다. 모두 브라우저에서 로컬로 실행되며 파일을 업로드하지 않습니다. 대부분의 도구는 HTML 파일 하나라서 내려받아 오프라인에서도 쓸 수 있습니다.",
    statTools: "도구", statOffline: "로컬 실행", statUpload: "업로드",
    open: "도구 열기", download: ".html 내려받기", updated: "업데이트",
    readmeTitle: "안내",
    readme: ["모든 도구는 브라우저 안에서 파일을 처리하며 서버로 보내지 않습니다.", "대부분의 도구는 독립된 HTML 파일 하나이므로 내려받아 오프라인으로 열 수 있습니다. ArchUV처럼 여러 파일로 된 도구는 온라인에서 열면 됩니다.", "문의나 제안은 홈페이지의 연락처로 보내 주세요."],
    home: "STUDIO 7 홈으로",
    help: "명령어: ls · open <도구> · 1-9 · readme · home · zh/en/ko · light/dark · clear",
    unknown: "알 수 없는 명령: ", opened: "열림 ", lang: "언어",
    skip: "건너뛰기 [ESC]", skipLabel: "시작 애니메이션 건너뛰기", boot: "시작 애니메이션",
    hint: "이동 = 밝히기 · / = 명령 입력"
  }
};
