import { PageHead } from "@/components/admin/ui";
import { ColourEditor, type ColourResult } from "@/components/admin/colour-editor";
import { requireUser } from "@/lib/auth";
import { getTheme, isCustomTheme } from "@/lib/theme";

export const metadata = { title: "Colour" };

export default async function ColourScreen({ result }: { result?: ColourResult }) {
  await requireUser();
  const theme = await getTheme();

  return (
    <>
      <PageHead
        eyebrow="System · colour"
        title="Website colour"
        lead="Six colours drive the whole site. Surfaces, borders, muted text, the copper gradient and the hero glow are derived from them, so the palette stays coherent everywhere — header, footer, quote form and every page."
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        <ColourEditor initial={theme} custom={isCustomTheme(theme)} result={result} />
      </div>
    </>
  );
}
