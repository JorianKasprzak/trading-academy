// Development-only workaround: this Windows sandbox cannot query the user profile.
const os = require('node:os');
const original = os.userInfo;
os.userInfo = (...args) => {
  try {
    return original(...args);
  } catch (error) {
    if (error.code !== 'ERR_SYSTEM_ERROR') throw error;
    return {
      username: process.env.USERNAME || 'alpha-dev',
      homedir: process.env.USERPROFILE,
      uid: -1,
      gid: -1,
      shell: null,
    };
  }
};
