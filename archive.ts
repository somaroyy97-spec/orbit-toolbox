import { PDFDocument, PDFName, PDFHexString, PDFString } from "pdf-lib";
import { Kit, info } from "./workspace";
import { load, raster, append } from "./pages";
export function archive(k: Kit) {
  k.form(
    ".pdf",
    false,
    info(
      "Builds a flattened PDF/A-2b candidate with sRGB output intent and XMP metadata. Text, forms and annotations become pixels. Check conformance with an independent validator before archiving.",
    ),
    "Export archival copy",
    async ([file]) => {
      const source = await load(file);
      const doc = await PDFDocument.create({ updateMetadata: false });
      const ctx = doc.context;
      const profile = await fetch("/srgb.icc", {
        signal: AbortSignal.timeout(12000),
      });
      if (!profile.ok) throw Error("Missing color profile.");
      const icc = ctx.register(
        ctx.flateStream(new Uint8Array(await profile.arrayBuffer()), { N: 3 }),
      );
      const intent = ctx.register(
        ctx.obj({
          Type: "OutputIntent",
          S: "GTS_PDFA1",
          OutputConditionIdentifier: PDFString.of("sRGB"),
          Info: PDFString.of("sRGB IEC61966-2.1"),
          DestOutputProfile: icc,
        }),
      );
      doc.catalog.set(PDFName.of("OutputIntents"), ctx.obj([intent]));
      const xmp =
        '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description></rdf:RDF></x:xmpmeta>\n<?xpacket end="w"?>';
      doc.catalog.set(
        PDFName.of("Metadata"),
        ctx.register(
          ctx.stream(new TextEncoder().encode(xmp), {
            Type: "Metadata",
            Subtype: "XML",
          }),
        ),
      );
      const id = PDFHexString.of(crypto.randomUUID().replaceAll("-", ""));
      ctx.trailerInfo.ID = ctx.obj([id, id]);
      for (let n = 1; n <= source.numPages; n++) {
        if (k.signal.aborted) return;
        k.note("Rendering page " + n + " / " + source.numPages);
        const { c, w, h } = await raster(source, n, 2);
        await append(doc, c, w, h, 0.96);
      }
      source.cleanup();
      k.download(await doc.save({ useObjectStreams: false }), "archive.pdf");
      k.note(
        "Archival candidate created. Conformance has not been independently verified.",
      );
    },
  );
}
