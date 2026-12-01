import config from './.playwright-objective-guidance.config.js';
const sizes = [[360, 800], [768, 1024], [1024, 900], [1440, 1000]];
export default {...config, projects: sizes.flatMap(([width, height]) => ['light', 'dark'].map(theme => ({
  name: `${width}-${theme}`,
  use: {viewport: {width, height}},
})))};
