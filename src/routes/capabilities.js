function handleCapabilitiesRoute(req, res, serverConfig, sessionKeys) {
  if (req.url !== '/api/capabilities' || req.method !== 'GET') return false;

  const geminiKey = sessionKeys
    ? sessionKeys.resolveApiKey(req, serverConfig)
    : (serverConfig.apiKey || process.env.GEMINI_API_KEY || '');
  const elevenKey = serverConfig.elevenlabsApiKey || process.env.ELEVENLABS_API_KEY || '';
  const model = sessionKeys
    ? sessionKeys.resolveModel(req, serverConfig)
    : (serverConfig.model || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');

  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify({
    configured: Boolean(geminiKey),
    model,
    capabilities: {
      text: true,
      vision: Boolean(geminiKey),
      audioInput: Boolean(geminiKey),
      imageGeneration: false,
      videoGeneration: false,
      ttsElevenLabs: Boolean(elevenKey)
    }
  }));
  return true;
}

module.exports = { handleCapabilitiesRoute };
