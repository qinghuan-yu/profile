import photoSources from './assets/projects/sources.json' with { type: 'json' };

export const github = 'https://github.com/qinghuan-yu';
export const brand = 'Qing-UU';
export const siteName = 'Qing-UU // Personal Node';
export const siteURL = 'https://info.reliarc.com';
export const slogan = 'Notes on code, music and things I build.';
export const email = 'Qing-UU@reliarc.com';
export const links = {
  blog: 'https://blog.reliarc.com',
  music: 'https://music.163.com/#/artist?id=100570638',
  steam: 'https://steamcommunity.com/id/qing_uu/'
};

// 个人资料沿用旧主页；项目说明来自公开 README。场景插画的来源单独保留。
const chapters = [
  ['MCMer', '8da8bd', 'Code, AI, Modeling', 'Check a model against the original problem. Add a missing constraint and see why the best score drops from 23 to 22.', `${github}/MCMer`, 'PROJECT / VUE + FASTAPI'],
  ['Dialograph', 'd5a07f', 'Code, AI, Analysis', 'Search chats locally. Follow each claim in an AI report back to the messages that support or challenge it.', `${github}/Dialograph`, 'PROJECT / PYTHON + SQLITE'],
  ['Pianalysis', 'afa6bf', 'Code, Music, MIDI', 'Start with a melody. Listen to the suggested chords, edit them, then generate the piano accompaniment.', `${github}/Pianalysis`, 'PROJECT / MIDI + HARMONY'],
  ['Decision Arena', 'b7c6a6', 'Code, AI, Agents', 'Agents examine a decision, question each other and score proposals. Conversations and results are saved for review.', `${github}/deconstruct`, 'PROJECT / FASTAPI + SSE'],
  ['Melody Annotator', '9cbbc1', 'Code, Music, MIDI', 'Finds the melody in piano MIDI with the Skyline algorithm. Correct notes on a piano roll, listen back, and export separate MIDI tracks.', `${github}/vue-piano`, 'PROJECT / VUE + TONE.JS'],
  ['ESP32 GIF Player', 'c1b49f', 'Code, Hardware, ESP32', 'Reads GIF files from a TF card and plays them on an ST7789 display driven by an ESP32.', `${github}/gif-player`, 'PROJECT / ESP32 + C++'],
  ['About Qing-UU', '95afc4', 'Study, Links', 'I study computer science at Jiangxi University of Finance and Economics. I write code, play piano and build music and hardware projects.', github, 'PROFILE'],
  ['Computer Science', 'b4a7bd', 'Study, Code', 'Studying Computer Science and Technology at Jiangxi University of Finance and Economics since 2026.', github, 'EDUCATION / 2026 TO PRESENT'],
  ['Software Engineering', 'b7c4d1', 'Study, Code', 'Studied Software Engineering at Jiangxi University of Finance and Economics from 2024 to 2026, focusing on VR software development.', github, 'EDUCATION / 2024 TO 2026'],
  ['Piano & Music', 'b2afc8', 'Music, Links', 'I play piano and publish music as Qing-UU on NetEase Cloud Music.', links.music, 'MUSIC / NETEASE'],
  ['Blog', 'd6b990', 'Links, Study', 'Study notes and project write-ups.', links.blog, 'WRITING / BLOG.RELIARC.COM'],
  ['GitHub', 'a3b8d5', 'Links, Code', 'Source code, ongoing projects and experiments.', github, 'CODE / QINGHUAN-YU'],
  ['Steam', 'b5c8bc', 'Links', 'My Steam profile, qing_uu.', links.steam, 'ELSEWHERE / QING_UU'],
  ['Get in Touch', 'c7bba6', 'Links', 'Email me at Qing-UU@reliarc.com.', `mailto:${email}`, 'CONTACT / EMAIL']
];
const files = ['Avg_38_i04.png','Avg_38_i09.png','Avg_38_i03.png','Avg_29_i06.png','Avg_29_i03.png','Avg_29_i07.png','Avg_29_i10.png','Avg_38_i06.png','Avg_38_i10.png','Avg_38_i08.png','Avg_29_i12.png','Avg_38_i12.png','Avg_38_i05.png','Avg_38_i13.png'];
const projectCovers = ['mcmer', 'dialograph', 'pianalysis', 'decision-arena', 'melody-annotator', 'gif-player'];
export const studies = chapters.map(([name, uiColor, tags, description, projectURL, clientName], index) => {
  const number = String(index + 1).padStart(2, '0');
  const slug = name.toLowerCase().replaceAll(' & ', '-').replaceAll(' ', '-');
  const cover = projectCovers[index];
  const photo = photoSources.images.find(image => image.id === cover);
  const filmCover = ['mcmer', 'dialograph', 'pianalysis'].includes(cover);
  const thumbnail = filmCover ? '/pv/cards/' + name + '.jpg' : cover ? `/assets/projects/${cover}-stock.jpg` : `/assets/rhine/${number}.png`;
  return {
    id: `qing-uu-${number}`, name, slug, description, uiColor, tags,
    clientName, completionDate: null,
    priority: index + 1, projectURL,
    artworkSource: filmCover ? projectURL : cover ? photo.source : `https://prts.wiki/w/文件:${files[index]}`,
    projectLogo: { url: '/assets/daily/wordmark.png', width: 400, height: 200 },
    video: { url: thumbnail, thumbnail }
  };
});
