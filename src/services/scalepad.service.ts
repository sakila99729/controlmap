export interface ScalePadHealthResponse {
  status: 'Connected' | 'Not Connected';
  connected: boolean;
  client_name?: string | null;
  reason?: string;
  details?: Record<string, unknown> | null;
}

export class ScalePadService {
  /**
   * Retrieves the connection health of a client from the ScalePad ControlMap API.
   *
   * @param urlConnectionName The URL connection name configured on the Organization
   * @returns Promise<ScalePadHealthResponse>
   */
  async getClientHealth(
    urlConnectionName: string | null | undefined
  ): Promise<ScalePadHealthResponse> {
    // If urlConnectionName is missing, null, empty string, or whitespace:
    // Return 'Not Connected' without making an external HTTP request.
    if (!urlConnectionName || urlConnectionName.trim().length === 0) {
      return {
        status: 'Not Connected',
        connected: false,
        reason: 'No url_connection_name configured',
      };
    }

    const trimmedName = urlConnectionName.trim();
    const apiKey = process.env.SCALEPAD_API_KEY || '';
    const apiUrl = `https://api.scalepad.com/controlmap/v1/clients/health?filter[client.name]=in:${encodeURIComponent(trimmedName)}`;

    let signal: AbortSignal | undefined;
    let timeoutId: NodeJS.Timeout | undefined;

    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      try {
        signal = AbortSignal.timeout(8000);
      } catch {
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 8000);
        signal = controller.signal;
      }
    } else {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 8000);
      signal = controller.signal;
    }

    try {
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
          'Accept': 'application/json',
        },
        signal,
      });

      if (!response.ok) {
        return {
          status: 'Not Connected',
          connected: false,
          reason: `ScalePad API returned HTTP ${response.status}`,
        };
      }

      const json = await response.json();

      // Handle both { data: [...] } and raw array responses
      const clients: Array<Record<string, unknown>> = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
        ? json
        : [];

      if (clients.length === 0) {
        return {
          status: 'Not Connected',
          connected: false,
          reason: 'Client not found in ScalePad',
        };
      }

      // Find matching client by name or client_name or url_connection_name
      const matchingClient = clients.find((client) => {
        const candidateName =
          (typeof client.name === 'string' && client.name) ||
          (typeof client.client_name === 'string' && client.client_name) ||
          (typeof client.url_connection_name === 'string' && client.url_connection_name);
        if (candidateName) {
          return candidateName.trim().toLowerCase() === trimmedName.toLowerCase();
        }
        return clients.length === 1;
      });

      if (!matchingClient) {
        return {
          status: 'Not Connected',
          connected: false,
          reason: 'Client not found in ScalePad',
        };
      }

      // Check if client is explicitly disconnected/inactive if such status is present
      const clientStatus =
        typeof matchingClient.status === 'string'
          ? matchingClient.status.toLowerCase()
          : '';
      const isDisconnected = clientStatus === 'disconnected' || clientStatus === 'inactive';

      if (isDisconnected) {
        return {
          status: 'Not Connected',
          connected: false,
          client_name:
            (typeof matchingClient.name === 'string' && matchingClient.name) ||
            (typeof matchingClient.client_name === 'string' && matchingClient.client_name) ||
            trimmedName,
          reason: `ScalePad client status: ${matchingClient.status}`,
          details: sanitizeDetails(matchingClient),
        };
      }

      const clientName =
        (typeof matchingClient.name === 'string' && matchingClient.name) ||
        (typeof matchingClient.client_name === 'string' && matchingClient.client_name) ||
        trimmedName;

      return {
        status: 'Connected',
        connected: true,
        client_name: clientName,
        details: sanitizeDetails(matchingClient),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        status: 'Not Connected',
        connected: false,
        reason: `ScalePad request failed: ${message}`,
      };
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }
}

/**
 * Removes sensitive keys from details to guarantee process.env.SCALEPAD_API_KEY
 * or any token is never exposed in the returned response.
 */
function sanitizeDetails(details: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(details)) {
    const lowerKey = key.toLowerCase();
    if (
      lowerKey.includes('api_key') ||
      lowerKey.includes('apikey') ||
      lowerKey.includes('secret') ||
      lowerKey.includes('password') ||
      lowerKey.includes('token')
    ) {
      continue;
    }
    sanitized[key] = value;
  }
  return sanitized;
}

export const scalepadService = new ScalePadService();
export const getClientHealth = (name: string | null | undefined) =>
  scalepadService.getClientHealth(name);
