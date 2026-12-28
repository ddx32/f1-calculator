const format = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });

export const formatUnixDate = (seconds: number) =>
  format.format(new Date(seconds * 1000));
