importScripts("./qpdf.js");
self.onmessage = async ({ data }) => {
  try {
    const mod = await Module({
      noInitialRun: true,
      print: () => {},
      printErr: () => {},
    });
    mod.FS.writeFile("/input.pdf", data.input);
    const result = mod.callMain([...data.options, "/input.pdf", "/output.pdf"]);
    if (result !== 0 && result !== 3) throw new Error();
    const output = mod.FS.readFile("/output.pdf");
    self.postMessage({ output, warning: result === 3 });
  } catch {
    self.postMessage({
      error:
        "Unable to process the PDF. Check your password or try another file.",
    });
  }
};
