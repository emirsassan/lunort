await Bun.build({
    entrypoints: [__dirname + "/../src/index.ts"],
    outdir: './build',
});