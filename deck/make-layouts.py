#!/usr/bin/env python3
"""Writes the Steam Input layouts in this folder. Every button sends a key, so the game doesn't rely on Chrome finding a controller."""
import os
KINDS = {'steamdeck': ('controller_neptune', 'Steam Deck'), 'ps4': ('controller_ps4', 'PS4'), 'ps5': ('controller_ps5', 'PS5'), 'ps5_edge': ('controller_ps5_edge', 'DualSense Edge')}
def out(node, d=0):
    t = '\t' * d
    return ''.join(f'{t}"{k}"\n{t}{{\n{out(v, d + 1)}{t}}}\n' if isinstance(v, list) else f'{t}"{k}"\t\t"{v}"\n' for k, v in node)
def press(name, what, label, kind='Full_Press'):
    return (name, [('activators', [(kind, [('bindings', [('binding', f'{what}, {label}, , ')])])]), ('disabled_activators', [])])
def group(i, mode, inputs, settings=()):
    g = [('id', i), ('mode', mode), ('name', ''), ('description', ''), ('inputs', inputs)]
    return ('group', g + ([('settings', list(settings))] if settings else []))
def arrows(): return [press('dpad_' + a, f'key_press {k}_ARROW', l) for a, k, l in [('north', 'UP', 'Up'), ('south', 'DOWN', 'Down'), ('east', 'RIGHT', 'Right'), ('west', 'LEFT', 'Left')]]
def layout(file, kind, label):
    title, desc = f'Game Night ({label})', 'D-pad or left stick: move. Bottom button: choose. Right button: back. Menu buttons: menu.'
    return out([('controller_mappings', [
        ('version', 3), ('revision', 1), ('title', title), ('description', desc), ('creator', 0), ('progenitor', ''), ('url', f'template://{file}'), ('export_type', 'template'), ('controller_type', kind), ('controller_caps', 23117823), ('major_revision', 0), ('minor_revision', 0), ('Timestamp', 0),
        ('actions', [('Default', [('title', 'Default'), ('legacy_set', 1)])]), ('action_layers', []), ('localization', [('english', [('title', title), ('description', desc)])]),
        group(0, 'four_buttons', [press('button_a', 'key_press RETURN', 'Choose'), press('button_b', 'key_press ESCAPE', 'Back')]),
        group(1, 'dpad', arrows(), [('requires_click', 0)]),
        group(2, 'dpad', arrows(), [('requires_click', 0)]),
        group(3, 'absolute_mouse', [press('click', 'mouse_button LEFT', 'Click', 'Soft_Press')]),
        group(4, 'joystick_mouse', [press('click', 'mouse_button LEFT', 'Click')], [('output_joystick', 2)]),
        group(5, 'trigger', [press('click', 'mouse_button LEFT', 'Click')]),
        group(6, 'switches', [press('button_escape', 'key_press TAB', 'Menu'), press('button_menu', 'key_press TAB', 'Menu')]),
        ('preset', [('id', 0), ('name', 'Default'), ('group_source_bindings', [(6, 'switch active'), (0, 'button_diamond active'), (1, 'dpad active'), (2, 'joystick active'), (3, 'right_trackpad active'), (4, 'right_joystick active'), (5, 'right_trigger active')])]),
        ('settings', [('left_trackpad_mode', 0), ('right_trackpad_mode', 0)])])])
here = os.path.dirname(os.path.abspath(__file__))
for k, (kind, label) in KINDS.items():
    f = f'game_night_{k}.vdf'
    with open(os.path.join(here, f), 'w', encoding='utf-8') as h: h.write(layout(f, kind, label))
