import { CATALOG_MAP } from './catalog';
import type { Direction, PlacedFurniture } from '../types/nexus';

export type PixelRoom = { id: string; name: string; subtitle: string; wall: string; floor: string; accent: string; items: PlacedFurniture[] };
type Seed = [string, number, number, Direction?];
const make = (room: string, seeds: Seed[]): PlacedFurniture[] => seeds.map(([catalogId, x, y, rotation = 0], index) => ({ id: `${room}-${index}`, catalogId, x, y, rotation }));
const room = (id: string, name: string, subtitle: string, wall: string, floor: string, accent: string, seeds: Seed[]): PixelRoom => ({ id, name, subtitle, wall, floor, accent, items: make(id, seeds) });

export const PIXEL_ROOMS: PixelRoom[] = [
  room('recepcao', 'Recepção', 'O ponto de encontro do NEXUS', '#d8d1bd', '#c7ae88', '#748d74', [
    ['reception_desk',2,2],['totem_map',6,1],['events_board',4,0],['curved_sofa',6,4,2],['coffee_table',6,5],['potted_monstera',0,1],['potted_monstera',9,1],['floor_lamp',8,3],['mm_monogram',1,0]
  ]),
  room('escritorio', 'Escritório', 'Direção, foco e planejamento', '#d8d1c6', '#b89165', '#8d785e', [
    ['work_desk',3,2],['curved_monitor',3,2],['office_chair',3,3,2],['planning_board',7,0],['meeting_table',6,4],['wood_chair',6,5,2],['bookshelf',0,1],['sideboard_cabinet',8,2],['desk_lamp',4,2],['floor_lamp',8,5],['potted_monstera',1,5]
  ]),
  room('studio', 'Estúdio digital', 'Criação e odontologia digital', '#d1d8d3', '#b5a582', '#738b89', [
    ['work_desk',2,2],['imac_prop',2,2],['macbook_prop',3,2],['office_chair',2,3,2],['lab_bench',6,2],['pc_tower',7,2],['wacom_tablet',6,2],['curved_monitor',7,2],['sideboard_cabinet',8,4],['small_plant',8,4],['floor_lamp',0,3]
  ]),
  room('origo', 'Laboratório ORIGO 3D', 'Ciência que ganha forma', '#d6dedb', '#c5ccbd', '#6d9291', [
    ['lab_bench',2,2],['printer_3d',2,2],['microscope_prop',3,2],['lab_bench',6,2],['imac_prop',6,2],['origo_vitrine',0,2],['showroom_pedestal',8,2],['showroom_pedestal',8,4],['office_chair',5,4,2],['wardrobe_cabinet',1,0],['potted_monstera',9,6]
  ]),
  room('biblioteca', 'Biblioteca', 'Ideias, silêncio e uma passagem', '#cfc0aa', '#a9845e', '#857557', [
    ['bookshelf',0,1],['bookshelf',0,3],['secret_bookshelf',8,0],['bookshelf',9,2],['reading_table',4,3],['lounge_chair',3,4,2],['lounge_chair',6,3,1],['floor_lamp',6,4],['time_capsule',8,5],['small_plant',1,6]
  ]),
  room('galeria', 'Galeria de trajetória', 'Memórias em exposição', '#dad1c2', '#c7ad8b', '#ad8a65', [
    ['trajectory_wall',2,0],['mm_monogram',6,0],['showroom_pedestal',2,3],['showroom_pedestal',5,3],['showroom_pedestal',8,3],['time_capsule',5,5],['garden_bench',1,5,2],['floor_lamp',8,5],['potted_monstera',9,0]
  ]),
  room('convivencia', 'Convivência', 'Pausa, café e boas conversas', '#d4cbb9', '#ac8b66', '#8a9b77', [
    ['cinema_sofa',2,3],['curved_sofa',7,3,1],['coffee_table',4,4],['coffee_bar',0,2],['kitchen_island',6,1],['fireplace',9,1],['lounge_chair',2,5,2],['floor_lamp',8,5],['pixel_cat',6,5],['potted_monstera',0,5]
  ]),
  room('cinema', 'Cinema', 'Histórias em tela grande', '#a7a6a1', '#6c625c', '#c69d69', [
    ['media_tv',4,1],['sideboard_cabinet',4,2],['cinema_sofa',3,5],['cinema_sofa',7,5],['coffee_table',5,4],['lava_lamp',0,2],['lava_lamp',9,2],['potted_monstera',0,6]
  ]),
  room('observatorio', 'Observatório', 'Um lugar para olhar mais longe', '#818f9b', '#6b7884', '#c0a67c', [
    ['telescope',5,2],['lounge_chair',2,4,2],['reading_table',7,4],['desk_lamp',7,4],['bookshelf',0,1],['showroom_pedestal',8,2],['floor_lamp',1,5],['potted_monstera',9,6]
  ]),
  room('origo_core', 'ORIGO_CORE', 'O espaço por trás da estante', '#545d60', '#4b4547', '#9fc2bd', [
    ['secret_arcade',5,2],['secret_vinyl',2,3],['sideboard_cabinet',8,2],['lava_lamp',8,2],['bookshelf',0,1],['time_capsule',6,5],['lounge_chair',3,5,2],['mm_monogram',6,0]
  ]),
];

export const ROOM_MAP = Object.fromEntries(PIXEL_ROOMS.map(room => [room.id, room])) as Record<string, PixelRoom>;
export const AVAILABLE_ITEMS = Object.values(CATALOG_MAP).filter(item => !item.secretOnly || item.id === 'secret_bookshelf');
