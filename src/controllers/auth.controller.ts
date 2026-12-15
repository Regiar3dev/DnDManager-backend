import { Request, Response } from "express";
import AuthService from "../services/auth.service";
import DemoAuthService from "../services/DemoAuth.service";

export default class AuthController {
    static async register(req: Request, res: Response) {
        const { email, password, displayName } = req.body;
        try {
            const user = await AuthService.registerUser(email, password, displayName);
            res.status(201).json(user);
        } catch (error) {
            console.error('Error registering user:', error);
            res.status(400).json({ error: (error as Error).message });
        }
    }

    static async login(req: Request, res: Response) {
        const firebaseId = req.auth.uid;

        const user = await AuthService.login(firebaseId);
        res.status(200).json(user);
    }

    static async demoRegister(req: Request, res: Response) {
        const { email, password, displayName } = req.body;
        if (!email || !password || !displayName) {
            return res.status(400).json({ error: 'Email, contraseña y nombre son obligatorios' });
        }
        try {
            const { user, token } = await DemoAuthService.register(email, password, displayName);
            res.status(201).json({ user, token });
        } catch (error) {
            res.status(400).json({ error: (error as Error).message });
        }
    }

    static async demoLogin(req: Request, res: Response) {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contraseña son obligatorios' });
        }
        try {
            const { user, token } = await DemoAuthService.login(email, password);
            res.status(200).json({ user, token });
        } catch (error) {
            res.status(401).json({ error: (error as Error).message });
        }
    }
}
