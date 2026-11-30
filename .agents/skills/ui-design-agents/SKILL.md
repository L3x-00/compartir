---
name: ui-design-agents
description: Aplica metodologías de diseño UI/UX frontend (design systems, componentes React, arquitectura CSS) para generar interfaces profesionales.
---

# Instrucciones de Diseño UI/UX

Cuando el usuario pida diseñar, crear o mejorar una interfaz de usuario, sigue estas metodologías extraídas de la colección de agentes de diseño frontend.

## 1. Generador de Design System
Antes de escribir código de UI, define un sistema de diseño básico:
- **Tokens Semánticos**: Usa variables para colores (primario, fondo, texto), espaciado (escala de 4px u 8px) y tipografía. Nunca uses colores directos en los componentes; usa los tokens [citation:10].
- **Tipografía**: Establece una jerarquía clara (títulos, cuerpo, etc.) y una escala que se adapte de móvil a escritorio.
- **Componentes**: Diseña variantes de componentes (botones, tarjetas) usando los tokens, en lugar de sobrescribir estilos con clases sueltas.

## 2. Arquitecto de Componentes React
Si el stack es React:
- Usa TypeScript.
- Crea componentes que sean accesibles (roles ARIA correctos, navegación por teclado).
- Mantén los estilos encapsulados y predecibles.

## 3. Especialista en CSS
- Organiza el CSS de forma escalable (por ejemplo, usando metodologías como BEM o utilidades atómicas si usas Tailwind).
- Respeta `prefers-reduced-motion` para las animaciones [citation:7].

## Principio Clave
La accesibilidad no es opcional: asegura un contraste mínimo de 4.5:1 en texto, estados de foco visibles y soporte para lectores de pantalla en componentes interactivos.