// Permite simular en vivo la caída del servicio de IA durante la demo.
let simulateFailure = process.env.DIALOGUE_SIMULATE_FAILURE === 'true';

export const DialogueFailureSwitch = {
  get: () => simulateFailure,
  set: (value: boolean) => { simulateFailure = value; },
};
