// Cloudflare Workers Function para proxy seguro de Gemini API
// Este archivo debe estar en: /functions/api/gemini.js

export async function onRequestPost(context) {
    const { request, env } = context;
    
    // Obtener API Key de Variables Secretas de Cloudflare
    const GEMINI_API_KEY = env.GEMINI_API_KEY;
    
    if (!GEMINI_API_KEY) {
        return new Response(
            JSON.stringify({ 
                error: 'GEMINI_API_KEY no está configurada en Variables Secretas de Cloudflare' 
            }),
            { 
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            }
        );
    }
    
    try {
        // Obtener el body de la solicitud (mensaje del usuario y system instructions)
        const requestBody = await request.json();
        
        // CORRECCIÓN: Usar el dominio de Sears como fallback para evitar bloqueos de seguridad
        const origin = request.headers.get('Origin') || request.headers.get('Referer') || 'https://sears-bdv.pages.dev';
        
        // CORRECCIÓN: Usar un modelo existente y estable (1.5 Flash)
        const GEMINI_MODEL = 'gemini-2.0-flash-exp';
        const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
        
        // Hacer la solicitud a Gemini API
        // IMPORTANTE: Se envía el Referer para que Google Cloud valide las restricciones de dominio
        const geminiResponse = await fetch(GEMINI_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Referer': origin
            },
            body: JSON.stringify(requestBody)
        });
        
        // Si la respuesta de Google no es exitosa
        if (!geminiResponse.ok) {
            const errorText = await geminiResponse.text();
            return new Response(
                JSON.stringify({ 
                    error: 'Error en Gemini API',
                    details: errorText 
                }),
                { 
                    status: geminiResponse.status,
                    headers: { 'Content-Type': 'application/json' }
                }
            );
        }
        
        // Retornar la respuesta de Gemini al banner de Sears
        const geminiData = await geminiResponse.json();
        return new Response(
            JSON.stringify(geminiData),
            {
                status: 200,
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type'
                }
            }
        );
        
    } catch (error) {
        return new Response(
            JSON.stringify({ 
                error: 'Error interno del servidor en el Worker',
                message: error.message 
            }),
            { 
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            }
        );
    }
}

// Manejar solicitudes OPTIONS (CORS preflight)
export async function onRequestOptions() {
    return new Response(null, {
        status: 204,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        }
    });
}