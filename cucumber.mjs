export default {
  paths: ['features/**/*.feature'],
  import: ['features/steps/**/*.ts'],
  format: ['progress-bar', 'html:reports/cucumber.html'],
};
