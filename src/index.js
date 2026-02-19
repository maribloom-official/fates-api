/**
 * Fates Map API Worker
 * Cloudflare D1 Database와 연동하여 점집 데이터를 제공합니다.
 */

// DB 레코드를 프론트엔드 형식으로 변환
function transformToFortuneTeller(record) {
  return {
    id: record.id.toString(),
    name: record.name,
    category: record.category || "기타",
    description: record.subtitle || "",
    address: record.address || "",
    phone: record.phone || "",
    instagram: record.instagram_url 
      ? record.instagram_url.replace(/^https?:\/\/(www\.)?instagram\.com\//, "") 
      : undefined,
    bookingUrl: record.youtube_url || undefined,
    lat: record.latitude || 37.5665,
    lng: record.longitude || 126.9780,
    specialties: record.category ? [record.category] : [],
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/api/fortune-tellers" && request.method === "GET") {
      try {
        console.info({ message: "Fetching fortune tellers from DB" });

        const { results } = await env.DB.prepare(
          "SELECT * FROM fates_map ORDER BY created_at DESC"
        ).all();

        console.info({ message: `Found ${results.length} records` });

        const transformed = results.map(transformToFortuneTeller);

        return new Response(JSON.stringify(transformed), {
          headers: corsHeaders,
        });
      } catch (error) {
        console.error({ message: "Database error", error: error.message });
        return new Response(
          JSON.stringify({ 
            error: "데이터 조회 실패", 
            details: error.message 
          }),
          { status: 500, headers: corsHeaders }
        );
      }
    }

    const idMatch = url.pathname.match(/^\/api\/fortune-tellers\/(\d+)$/);
    if (idMatch && request.method === "GET") {
      const id = idMatch[1];
      try {
        const { results } = await env.DB.prepare(
          "SELECT * FROM fates_map WHERE id = ?"
        ).bind(id).all();

        if (results.length === 0) {
          return new Response(
            JSON.stringify({ error: "해당 데이터를 찾을 수 없습니다." }),
            { status: 404, headers: corsHeaders }
          );
        }

        const transformed = transformToFortuneTeller(results[0]);
        return new Response(JSON.stringify(transformed), {
          headers: corsHeaders,
        });
      } catch (error) {
        console.error({ message: "Database error", error: error.message });
        return new Response(
          JSON.stringify({ 
            error: "데이터 조회 실패", 
            details: error.message 
          }),
          { status: 500, headers: corsHeaders }
        );
      }
    }

    return new Response(
      JSON.stringify({ 
        error: "Not Found",
        message: "사용 가능한 엔드포인트: GET /api/fortune-tellers" 
      }),
      { status: 404, headers: corsHeaders }
    );
  },
};