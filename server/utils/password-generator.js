module.exports.generatePassword = () => {
  const chars = [
    "a",
    "b",
    "c",
    "d",
    "e",
    "f",
    "g",
    "h",
    "i",
    "j",
    "k",
    "l",
    "m",
    "n",
    "o",
    "p",
    "q",
    "r",
    "s",
    "t",
    "u",
    "v",
    "w",
    "x",
    "y",
    "z",
  ];

  const pass = `${chars[Math.floor(Math.random() * 26)]}${
    chars[Math.floor(Math.random() * 26)]
  }${chars[Math.floor(Math.random() * 26)]}${
    chars[Math.floor(Math.random() * 26)]
  }${chars[Math.floor(Math.random() * 26)]}${
    chars[Math.floor(Math.random() * 26)]
  }${Math.floor(Math.random() * 10)}${Math.floor(
    Math.random() * 10
  )}${Math.floor(Math.random() * 10)}${Math.floor(Math.random() * 10)}`;

  return pass;
};
