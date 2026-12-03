import type { Brand } from "../types";
import type { CaptionInput, CaptionResult, IdeasInput, IdeasResult } from "./schema";

/**
 * Template-based SAMPLE output used when no AI provider is connected (and always in the public demo).
 * It is clearly labelled as a sample in the UI and never consumes quota. It is not AI and does not claim to be.
 */

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

export function sampleCaptions(brand: Brand, input: CaptionInput): CaptionResult {
  const es = input.language === "es";
  const topic = input.topic.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  const e = (s: string) => (input.emojis ? ` ${s}` : "");
  const cta = (en: string, esText: string) => (input.cta ? `\n\n${es ? esText : en}` : "");
  const name = brand.name;
  const tags = [...new Set([slug(name), slug(brand.industryLabel.split(/[&,]/)[0]), slug(brand.location.split(",")[0] ?? ""), "smallbusiness", "supportlocal"])].filter((t) => t.length >= 2);
  const v = es
    ? [
        `${topic}.${e("✨")}\nEn ${name} lo hacemos con calma y con cariño.${cta("", "Escríbenos y cuéntanos qué necesitas.")}`,
        `¿Ya conoces esto de ${name}? ${topic}.${e("👀")}\nTe lo contamos con calma y sin complicaciones.${cta("", "Reserva o consulta por mensaje directo.")}`,
        `Una historia corta: ${topic}.${e("💛")}\nAsí trabajamos en ${name}, día a día.${cta("", "Visítanos y compruébalo.")}`,
      ]
    : [
        `${topic}.${e("✨")}\nAt ${name}, we do it with care.${cta("Send us a message and tell us what you need.", "")}`,
        `Have you seen this from ${name}? ${topic}.${e("👀")}\nSimple, honest and made for you.${cta("Book or message us today.", "")}`,
        `A quick story: ${topic}.${e("💛")}\nThat’s how we work at ${name}, every day.${cta("Come by and see for yourself.", "")}`,
      ];
  const short = (s: string) => (input.length === "short" ? s.split("\n")[0] : s);
  return { variations: v.map((caption) => ({ caption: short(caption), hashtags: tags.slice(0, 6) })) };
}

export function sampleIdeas(brand: Brand, input: IdeasInput): IdeasResult {
  const es = input.language === "es";
  const n = brand.name;
  return {
    ideas: es
      ? [
          { title: "Un día en " + n, angle: "Muestra el detrás de cámaras: quién está, qué se prepara y cómo empieza el día.", format: "reel" },
          { title: "3 errores comunes", angle: "Un carrusel educativo con los errores más habituales de tus clientes y cómo evitarlos.", format: "carousel" },
          { title: "Pregunta a tu comunidad", angle: "Una story con caja de preguntas para recoger dudas y convertirlas en contenido.", format: "story" },
          { title: "Antes y después", angle: "Un resultado real (con permiso del cliente) que muestre el valor de lo que haces.", format: "post" },
          { title: "Conoce al equipo", angle: "Presenta a una persona del equipo con una anécdota o dato curioso.", format: "post" },
          { title: "Promoción de la semana", angle: "Una oferta concreta [detalle] con fecha límite clara y un llamado a la acción.", format: "story" },
        ]
      : [
          { title: "A day at " + n, angle: "Behind the scenes: who is in, what is being prepared and how the day starts.", format: "reel" },
          { title: "3 common mistakes", angle: "An educational carousel with the most common mistakes your customers make and how to avoid them.", format: "carousel" },
          { title: "Ask our community", angle: "A story with a question box to collect doubts and turn them into content.", format: "story" },
          { title: "Before and after", angle: "A real result (with the customer’s permission) that shows the value of what you do.", format: "post" },
          { title: "Meet the team", angle: "Introduce one team member with a story or fun fact.", format: "post" },
          { title: "This week’s offer", angle: "One concrete offer [details] with a clear deadline and a call to action.", format: "story" },
        ],
  };
}
