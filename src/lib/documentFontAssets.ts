import wenkaiRegular from "../assets/fonts/wenkai/MulEditorWenKai-Regular.woff2?url";
import wenkaiMedium from "../assets/fonts/wenkai/MulEditorWenKai-Medium.woff2?url";
import sotyrRegular from "../assets/fonts/sotyr/MulEditorFangsong-Regular.woff2?url";

export const bundledDocumentFonts = {
  wenkai: { family: "MulEditor WenKai", faces: [{ url: wenkaiRegular, weight: "400" }, { url: wenkaiMedium, weight: "500" }] },
  sotyr: { family: "MulEditor Fangsong", faces: [{ url: sotyrRegular, weight: "400" }] }
};

export const localDocumentFonts = {
  "fz-juzhen": { family: "MulEditor Juzhen Local", source: 'local("方正聚珍新仿"), local("方正聚珍新仿简体"), local("FZJuZXFK--GBK1-0"), local("FZJuZXF--GB1-0"), local("FZJuZXFK")' },
  wenyue: { family: "MulEditor Wenyue Local", source: 'local("文悦古体仿宋"), local("文悦古体仿宋（非商业使用）"), local("WenYue GuTiFangSong (Non-Commercial Use)")' }
};
