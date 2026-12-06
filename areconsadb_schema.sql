--
-- PostgreSQL database dump
--

\restrict CkTlTkHdGvakV7Aq8UhRpYWLliqOw4bl2fY2JBD9lga3fteRPsNW7e3tYaSFaYl

-- Dumped from database version 18.4 (Ubuntu 18.4-1.pgdg24.04+1)
-- Dumped by pg_dump version 18.4 (Ubuntu 18.4-1.pgdg24.04+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: actividad_equipos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.actividad_equipos (
    id integer NOT NULL,
    actividad_id integer,
    equipo_id integer,
    operador_id integer,
    horas_estimadas numeric(10,2) DEFAULT 0,
    observaciones text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: actividad_equipos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.actividad_equipos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: actividad_equipos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.actividad_equipos_id_seq OWNED BY public.actividad_equipos.id;


--
-- Name: actividad_recursos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.actividad_recursos (
    id integer NOT NULL,
    actividad_id integer,
    equipo_id integer,
    operario_id integer,
    horas_programadas numeric(8,2) DEFAULT 0.00,
    costo_asignado numeric(12,2) DEFAULT 0.00
);


--
-- Name: actividad_recursos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.actividad_recursos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: actividad_recursos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.actividad_recursos_id_seq OWNED BY public.actividad_recursos.id;


--
-- Name: actividades_proyecto; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.actividades_proyecto (
    id integer NOT NULL,
    proyecto_id integer,
    nombre_actividad character varying(255) NOT NULL,
    fecha_inicio date NOT NULL,
    fecha_fin date NOT NULL,
    costo_estimado numeric(12,2) DEFAULT 0,
    progreso integer DEFAULT 0,
    es_adicional boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: actividades_proyecto_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.actividades_proyecto_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: actividades_proyecto_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.actividades_proyecto_id_seq OWNED BY public.actividades_proyecto.id;


--
-- Name: alertas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alertas (
    id integer NOT NULL,
    entidad_tipo character varying(50) NOT NULL,
    entidad_id integer NOT NULL,
    documento_tipo character varying(100),
    fecha_vencimiento date NOT NULL,
    dias_aviso integer DEFAULT 15,
    enviado boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: alertas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.alertas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: alertas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.alertas_id_seq OWNED BY public.alertas.id;


--
-- Name: catalogo_actividades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.catalogo_actividades (
    id integer NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(255) NOT NULL,
    unidad_medida character varying(50) NOT NULL,
    duracion_estimada numeric(10,2) DEFAULT 0,
    costo_estimado_unitario numeric(12,2) DEFAULT 0,
    descripcion text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: catalogo_actividades_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.catalogo_actividades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: catalogo_actividades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.catalogo_actividades_id_seq OWNED BY public.catalogo_actividades.id;


--
-- Name: categorias_repuestos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categorias_repuestos (
    id integer NOT NULL,
    nombre character varying(100) NOT NULL,
    descripcion text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: categorias_repuestos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.categorias_repuestos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categorias_repuestos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.categorias_repuestos_id_seq OWNED BY public.categorias_repuestos.id;


--
-- Name: centros_costo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.centros_costo (
    id integer NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(200) NOT NULL,
    descripcion text,
    padre_id integer,
    nivel integer DEFAULT 1,
    activo boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: centros_costo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.centros_costo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: centros_costo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.centros_costo_id_seq OWNED BY public.centros_costo.id;


--
-- Name: clientes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clientes (
    id integer NOT NULL,
    razon_social character varying(200) NOT NULL,
    nit character varying(20),
    contacto_nombre character varying(200),
    contacto_email character varying(200),
    contacto_telefono character varying(20),
    direccion text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: clientes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.clientes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: clientes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.clientes_id_seq OWNED BY public.clientes.id;


--
-- Name: combustible_registros; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.combustible_registros (
    id integer NOT NULL,
    equipo_id integer,
    fecha date NOT NULL,
    galones numeric(10,2) NOT NULL,
    tipo_combustible_id integer,
    valor_galon numeric(12,2) NOT NULL,
    valor_total numeric(12,2) GENERATED ALWAYS AS ((galones * valor_galon)) STORED,
    kilometraje integer,
    centro_costo_id integer,
    factura_url text,
    observaciones text,
    created_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: combustible_registros_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.combustible_registros_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: combustible_registros_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.combustible_registros_id_seq OWNED BY public.combustible_registros.id;


--
-- Name: cotizaciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cotizaciones (
    id integer NOT NULL,
    cliente_id integer,
    equipo_id integer,
    numero_cotizacion character varying(50) NOT NULL,
    fecha_emision date DEFAULT CURRENT_DATE,
    detalles jsonb,
    estado character varying(50) DEFAULT 'pendiente'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    valor_total numeric(12,2) DEFAULT 0
);


--
-- Name: cotizaciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cotizaciones_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cotizaciones_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cotizaciones_id_seq OWNED BY public.cotizaciones.id;


--
-- Name: documentos_empleado; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.documentos_empleado (
    id integer NOT NULL,
    empleado_id integer,
    tipo_documento character varying(50) NOT NULL,
    numero_documento character varying(100),
    fecha_expedicion date,
    fecha_vencimiento date,
    archivo_url text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    alerta_enviada boolean DEFAULT false
);


--
-- Name: documentos_empleado_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.documentos_empleado_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: documentos_empleado_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.documentos_empleado_id_seq OWNED BY public.documentos_empleado.id;


--
-- Name: documentos_equipo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.documentos_equipo (
    id integer NOT NULL,
    equipo_id integer,
    tipo_documento character varying(50) NOT NULL,
    numero_documento character varying(100),
    fecha_expedicion date,
    fecha_vencimiento date NOT NULL,
    archivo_url text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    alerta_enviada boolean DEFAULT false
);


--
-- Name: documentos_equipo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.documentos_equipo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: documentos_equipo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.documentos_equipo_id_seq OWNED BY public.documentos_equipo.id;


--
-- Name: documentos_iso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.documentos_iso (
    id integer NOT NULL,
    codigo character varying(50) NOT NULL,
    titulo character varying(200) NOT NULL,
    tipo character varying(50) NOT NULL,
    version character varying(20) DEFAULT '1.0'::character varying,
    fecha_emision date DEFAULT CURRENT_DATE,
    fecha_revision date,
    descripcion text,
    archivo_url text,
    centro_costo_id integer,
    activo boolean DEFAULT true,
    created_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: documentos_iso_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.documentos_iso_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: documentos_iso_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.documentos_iso_id_seq OWNED BY public.documentos_iso.id;


--
-- Name: empleados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.empleados (
    id integer NOT NULL,
    nombres character varying(200) NOT NULL,
    apellidos character varying(200) NOT NULL,
    cedula character varying(20) NOT NULL,
    cargo character varying(100),
    email character varying(200),
    telefono character varying(20),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: empleados_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.empleados_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: empleados_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.empleados_id_seq OWNED BY public.empleados.id;


--
-- Name: equipos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipos (
    id integer NOT NULL,
    tipo character varying(100) NOT NULL,
    marca character varying(100),
    modelo character varying(100),
    placa character varying(20),
    numero_serie character varying(100),
    ano_fabricacion integer,
    estado character varying(50) DEFAULT 'disponible'::character varying,
    centro_costo_id integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: equipos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.equipos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: equipos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.equipos_id_seq OWNED BY public.equipos.id;


--
-- Name: fotos_mantenimiento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fotos_mantenimiento (
    id integer NOT NULL,
    mantenimiento_id integer,
    actividad_id integer,
    foto_url text NOT NULL,
    descripcion text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: fotos_mantenimiento_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.fotos_mantenimiento_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: fotos_mantenimiento_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.fotos_mantenimiento_id_seq OWNED BY public.fotos_mantenimiento.id;


--
-- Name: logs_iso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.logs_iso (
    id integer NOT NULL,
    usuario_id integer,
    accion character varying(200) NOT NULL,
    tabla_afectada character varying(100),
    registro_id integer,
    detalles text,
    ip_address inet,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: logs_iso_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.logs_iso_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: logs_iso_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.logs_iso_id_seq OWNED BY public.logs_iso.id;


--
-- Name: maestro_actividades_obra; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.maestro_actividades_obra (
    id integer NOT NULL,
    nombre character varying(150) NOT NULL
);


--
-- Name: maestro_actividades_obra_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.maestro_actividades_obra_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: maestro_actividades_obra_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.maestro_actividades_obra_id_seq OWNED BY public.maestro_actividades_obra.id;


--
-- Name: maestro_materiales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.maestro_materiales (
    id integer NOT NULL,
    nombre character varying(100) NOT NULL
);


--
-- Name: maestro_materiales_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.maestro_materiales_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: maestro_materiales_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.maestro_materiales_id_seq OWNED BY public.maestro_materiales.id;


--
-- Name: maestro_proveedores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.maestro_proveedores (
    id integer NOT NULL,
    nombre character varying(150) NOT NULL
);


--
-- Name: maestro_proveedores_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.maestro_proveedores_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: maestro_proveedores_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.maestro_proveedores_id_seq OWNED BY public.maestro_proveedores.id;


--
-- Name: mantenimiento_actividades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mantenimiento_actividades (
    id integer NOT NULL,
    mantenimiento_id integer,
    actividad_id integer,
    completado boolean DEFAULT false,
    fecha_completado timestamp without time zone,
    observaciones text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    fotos text[],
    repuestos_usados jsonb DEFAULT '[]'::jsonb,
    tiempo_inicio timestamp without time zone,
    tiempo_fin timestamp without time zone
);


--
-- Name: mantenimiento_actividades_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mantenimiento_actividades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mantenimiento_actividades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mantenimiento_actividades_id_seq OWNED BY public.mantenimiento_actividades.id;


--
-- Name: mantenimiento_repuestos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mantenimiento_repuestos (
    id integer NOT NULL,
    mantenimiento_id integer,
    repuesto_id integer,
    cantidad integer NOT NULL,
    costo_unitario numeric(12,2) NOT NULL,
    subtotal numeric(12,2) GENERATED ALWAYS AS (((cantidad)::numeric * costo_unitario)) STORED,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: mantenimiento_repuestos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mantenimiento_repuestos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mantenimiento_repuestos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mantenimiento_repuestos_id_seq OWNED BY public.mantenimiento_repuestos.id;


--
-- Name: mantenimientos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mantenimientos (
    id integer NOT NULL,
    equipo_id integer,
    tipo character varying(50) NOT NULL,
    fecha date NOT NULL,
    descripcion text,
    costo_total numeric(12,2),
    centro_costo_id integer,
    repuestos_usados jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    estado character varying(50) DEFAULT 'PENDIENTE'::character varying,
    porcentaje_completado integer DEFAULT 0,
    fecha_cierre date
);


--
-- Name: mantenimientos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mantenimientos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mantenimientos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mantenimientos_id_seq OWNED BY public.mantenimientos.id;


--
-- Name: movimientos_inventario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.movimientos_inventario (
    id integer NOT NULL,
    repuesto_id integer,
    tipo_movimiento character varying(20) NOT NULL,
    cantidad integer NOT NULL,
    costo_unitario numeric(12,2),
    referencia character varying(100),
    mantenimiento_id integer,
    observaciones text,
    created_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: movimientos_inventario_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.movimientos_inventario_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: movimientos_inventario_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.movimientos_inventario_id_seq OWNED BY public.movimientos_inventario.id;


--
-- Name: ordenes_trabajo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ordenes_trabajo (
    id integer NOT NULL,
    cliente_id integer,
    equipo_id integer,
    fecha_inicio date NOT NULL,
    fecha_fin date,
    horas_trabajadas integer,
    valor_total numeric(12,2),
    estado character varying(50) DEFAULT 'activa'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    porcentaje_avance integer DEFAULT 0
);


--
-- Name: ordenes_trabajo_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ordenes_trabajo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ordenes_trabajo_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ordenes_trabajo_id_seq OWNED BY public.ordenes_trabajo.id;


--
-- Name: ordenes_trabajo_new_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ordenes_trabajo_new_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ordenes_trabajo_new_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ordenes_trabajo_new_id_seq OWNED BY public.ordenes_trabajo.id;


--
-- Name: plantillas_actividades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.plantillas_actividades (
    id integer NOT NULL,
    tipo_mantenimiento character varying(50) NOT NULL,
    nombre character varying(200) NOT NULL,
    descripcion text,
    orden integer DEFAULT 0,
    obligatorio boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: plantillas_actividades_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.plantillas_actividades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: plantillas_actividades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.plantillas_actividades_id_seq OWNED BY public.plantillas_actividades.id;


--
-- Name: proveedores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proveedores (
    id integer NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(200) NOT NULL,
    contacto_nombre character varying(200),
    contacto_telefono character varying(50),
    contacto_email character varying(200),
    direccion text,
    nit character varying(50),
    tipo_servicio character varying(100),
    calificacion integer DEFAULT 3,
    activo boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: proveedores_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.proveedores_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proveedores_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.proveedores_id_seq OWNED BY public.proveedores.id;


--
-- Name: proyecto_actividades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proyecto_actividades (
    id integer NOT NULL,
    proyecto_id integer,
    nombre_actividad character varying(200) NOT NULL,
    fecha_inicio date NOT NULL,
    fecha_fin date NOT NULL,
    progreso integer DEFAULT 0,
    costo_estimado numeric(12,2) DEFAULT 0.00,
    costo_real numeric(12,2) DEFAULT 0.00,
    es_adicional boolean DEFAULT false,
    estado character varying(30) DEFAULT 'PENDIENTE'::character varying,
    fecha_creacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: proyecto_actividades_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.proyecto_actividades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proyecto_actividades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.proyecto_actividades_id_seq OWNED BY public.proyecto_actividades.id;


--
-- Name: proyecto_ordenes_compra; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proyecto_ordenes_compra (
    id integer NOT NULL,
    proyecto_id integer,
    numero_orden character varying(50) NOT NULL,
    tipo character varying(50) NOT NULL,
    monto_total numeric(12,2) DEFAULT 0.00,
    fecha_emision date DEFAULT CURRENT_DATE
);


--
-- Name: proyecto_ordenes_compra_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.proyecto_ordenes_compra_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proyecto_ordenes_compra_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.proyecto_ordenes_compra_id_seq OWNED BY public.proyecto_ordenes_compra.id;


--
-- Name: proyectos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proyectos (
    id integer NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(200) NOT NULL,
    cliente_id integer,
    solicitado_por character varying(100) NOT NULL,
    tipo_contrato character varying(50) DEFAULT 'OBRA_CIVIL'::character varying,
    maneja_aiu boolean DEFAULT false,
    estado character varying(30) DEFAULT 'EN_NEGOCIACION'::character varying,
    fecha_inicio date,
    fecha_fin_estimada date,
    fecha_creacion timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: proyectos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.proyectos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proyectos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.proyectos_id_seq OWNED BY public.proyectos.id;


--
-- Name: recibos_obra; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recibos_obra (
    id integer NOT NULL,
    tipo_documento character varying(50) DEFAULT 'REMISION_TRABAJO'::character varying,
    numero_recibo character varying(50) NOT NULL,
    fecha date DEFAULT CURRENT_DATE NOT NULL,
    equipo_id integer,
    operador_id integer,
    proyecto_id integer,
    cliente_contratante character varying(150),
    lugar_obra character varying(150),
    tipo_actividad character varying(150),
    material character varying(100),
    cantidad_m3 numeric(10,2) DEFAULT 0,
    horometro_inicial numeric(10,2) DEFAULT 0,
    horometro_final numeric(10,2) DEFAULT 0,
    horas_trabajadas numeric(10,2) DEFAULT 0,
    estado character varying(30) DEFAULT 'PENDIENTE'::character varying,
    observaciones text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    proveedor_id integer,
    material_id integer,
    actividad_obra_id integer,
    numero_planilla character varying(50)
);


--
-- Name: recibos_obra_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recibos_obra_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recibos_obra_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recibos_obra_id_seq OWNED BY public.recibos_obra.id;


--
-- Name: registro_uso_equipos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registro_uso_equipos (
    id integer NOT NULL,
    equipo_id integer,
    actividad_id integer,
    horometro_inicial numeric(10,2) DEFAULT 0,
    horometro_final numeric(10,2) NOT NULL,
    horas_trabajadas numeric(10,2) GENERATED ALWAYS AS ((horometro_final - horometro_inicial)) STORED,
    fecha_registro date DEFAULT CURRENT_DATE,
    observaciones text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: registro_uso_equipos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.registro_uso_equipos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registro_uso_equipos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.registro_uso_equipos_id_seq OWNED BY public.registro_uso_equipos.id;


--
-- Name: repuestos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.repuestos (
    id integer NOT NULL,
    codigo character varying(50) NOT NULL,
    nombre character varying(200) NOT NULL,
    descripcion text,
    categoria_id integer,
    unidad_medida character varying(20) DEFAULT 'UNIDAD'::character varying,
    stock_minimo integer DEFAULT 5,
    stock_actual integer DEFAULT 0,
    costo_unitario numeric(12,2),
    precio_venta numeric(12,2),
    ubicacion character varying(100),
    proveedor_id integer,
    compatible_equipos text[],
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: repuestos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.repuestos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: repuestos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.repuestos_id_seq OWNED BY public.repuestos.id;


--
-- Name: tipos_combustible; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tipos_combustible (
    id integer NOT NULL,
    nombre character varying(50) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: tipos_combustible_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tipos_combustible_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tipos_combustible_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tipos_combustible_id_seq OWNED BY public.tipos_combustible.id;


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id integer NOT NULL,
    email character varying(200) NOT NULL,
    password_hash text NOT NULL,
    perfil character varying(50) NOT NULL,
    empleado_id integer,
    activo boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    nombres character varying(200),
    apellidos character varying(200),
    telefono character varying(50),
    ultimo_acceso timestamp without time zone,
    intentos_fallidos integer DEFAULT 0
);


--
-- Name: usuarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.usuarios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuarios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.usuarios_id_seq OWNED BY public.usuarios.id;


--
-- Name: vista_resumen_combustible; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vista_resumen_combustible AS
 SELECT e.id AS equipo_id,
    e.tipo AS equipo_tipo,
    tc.nombre AS tipo_combustible,
    cr.fecha,
    cr.galones,
    cr.valor_galon,
    cr.valor_total,
    cr.kilometraje,
    cc.nombre AS centro_costo
   FROM (((public.combustible_registros cr
     JOIN public.equipos e ON ((cr.equipo_id = e.id)))
     LEFT JOIN public.tipos_combustible tc ON ((cr.tipo_combustible_id = tc.id)))
     LEFT JOIN public.centros_costo cc ON ((cr.centro_costo_id = cc.id)))
  ORDER BY cr.fecha DESC;


--
-- Name: vista_stock_repuestos; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vista_stock_repuestos AS
 SELECT r.id,
    r.codigo,
    r.nombre,
    c.nombre AS categoria,
    r.stock_minimo,
    r.stock_actual,
    r.costo_unitario,
    r.ubicacion,
        CASE
            WHEN (r.stock_actual <= r.stock_minimo) THEN 'CRITICO'::text
            WHEN (r.stock_actual <= (r.stock_minimo * 2)) THEN 'BAJO'::text
            ELSE 'NORMAL'::text
        END AS estado_stock,
    (r.stock_minimo - r.stock_actual) AS faltante_para_minimo
   FROM (public.repuestos r
     LEFT JOIN public.categorias_repuestos c ON ((r.categoria_id = c.id)))
  WHERE (r.stock_actual IS NOT NULL);


--
-- Name: actividad_equipos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_equipos ALTER COLUMN id SET DEFAULT nextval('public.actividad_equipos_id_seq'::regclass);


--
-- Name: actividad_recursos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_recursos ALTER COLUMN id SET DEFAULT nextval('public.actividad_recursos_id_seq'::regclass);


--
-- Name: actividades_proyecto id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividades_proyecto ALTER COLUMN id SET DEFAULT nextval('public.actividades_proyecto_id_seq'::regclass);


--
-- Name: alertas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alertas ALTER COLUMN id SET DEFAULT nextval('public.alertas_id_seq'::regclass);


--
-- Name: catalogo_actividades id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalogo_actividades ALTER COLUMN id SET DEFAULT nextval('public.catalogo_actividades_id_seq'::regclass);


--
-- Name: categorias_repuestos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categorias_repuestos ALTER COLUMN id SET DEFAULT nextval('public.categorias_repuestos_id_seq'::regclass);


--
-- Name: centros_costo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.centros_costo ALTER COLUMN id SET DEFAULT nextval('public.centros_costo_id_seq'::regclass);


--
-- Name: clientes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes ALTER COLUMN id SET DEFAULT nextval('public.clientes_id_seq'::regclass);


--
-- Name: combustible_registros id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.combustible_registros ALTER COLUMN id SET DEFAULT nextval('public.combustible_registros_id_seq'::regclass);


--
-- Name: cotizaciones id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizaciones ALTER COLUMN id SET DEFAULT nextval('public.cotizaciones_id_seq'::regclass);


--
-- Name: documentos_empleado id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_empleado ALTER COLUMN id SET DEFAULT nextval('public.documentos_empleado_id_seq'::regclass);


--
-- Name: documentos_equipo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_equipo ALTER COLUMN id SET DEFAULT nextval('public.documentos_equipo_id_seq'::regclass);


--
-- Name: documentos_iso id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_iso ALTER COLUMN id SET DEFAULT nextval('public.documentos_iso_id_seq'::regclass);


--
-- Name: empleados id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.empleados ALTER COLUMN id SET DEFAULT nextval('public.empleados_id_seq'::regclass);


--
-- Name: equipos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos ALTER COLUMN id SET DEFAULT nextval('public.equipos_id_seq'::regclass);


--
-- Name: fotos_mantenimiento id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fotos_mantenimiento ALTER COLUMN id SET DEFAULT nextval('public.fotos_mantenimiento_id_seq'::regclass);


--
-- Name: logs_iso id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logs_iso ALTER COLUMN id SET DEFAULT nextval('public.logs_iso_id_seq'::regclass);


--
-- Name: maestro_actividades_obra id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_actividades_obra ALTER COLUMN id SET DEFAULT nextval('public.maestro_actividades_obra_id_seq'::regclass);


--
-- Name: maestro_materiales id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_materiales ALTER COLUMN id SET DEFAULT nextval('public.maestro_materiales_id_seq'::regclass);


--
-- Name: maestro_proveedores id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_proveedores ALTER COLUMN id SET DEFAULT nextval('public.maestro_proveedores_id_seq'::regclass);


--
-- Name: mantenimiento_actividades id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_actividades ALTER COLUMN id SET DEFAULT nextval('public.mantenimiento_actividades_id_seq'::regclass);


--
-- Name: mantenimiento_repuestos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_repuestos ALTER COLUMN id SET DEFAULT nextval('public.mantenimiento_repuestos_id_seq'::regclass);


--
-- Name: mantenimientos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimientos ALTER COLUMN id SET DEFAULT nextval('public.mantenimientos_id_seq'::regclass);


--
-- Name: movimientos_inventario id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario ALTER COLUMN id SET DEFAULT nextval('public.movimientos_inventario_id_seq'::regclass);


--
-- Name: ordenes_trabajo id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ordenes_trabajo ALTER COLUMN id SET DEFAULT nextval('public.ordenes_trabajo_new_id_seq'::regclass);


--
-- Name: plantillas_actividades id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plantillas_actividades ALTER COLUMN id SET DEFAULT nextval('public.plantillas_actividades_id_seq'::regclass);


--
-- Name: proveedores id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proveedores ALTER COLUMN id SET DEFAULT nextval('public.proveedores_id_seq'::regclass);


--
-- Name: proyecto_actividades id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyecto_actividades ALTER COLUMN id SET DEFAULT nextval('public.proyecto_actividades_id_seq'::regclass);


--
-- Name: proyecto_ordenes_compra id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyecto_ordenes_compra ALTER COLUMN id SET DEFAULT nextval('public.proyecto_ordenes_compra_id_seq'::regclass);


--
-- Name: proyectos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyectos ALTER COLUMN id SET DEFAULT nextval('public.proyectos_id_seq'::regclass);


--
-- Name: recibos_obra id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra ALTER COLUMN id SET DEFAULT nextval('public.recibos_obra_id_seq'::regclass);


--
-- Name: registro_uso_equipos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registro_uso_equipos ALTER COLUMN id SET DEFAULT nextval('public.registro_uso_equipos_id_seq'::regclass);


--
-- Name: repuestos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repuestos ALTER COLUMN id SET DEFAULT nextval('public.repuestos_id_seq'::regclass);


--
-- Name: tipos_combustible id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipos_combustible ALTER COLUMN id SET DEFAULT nextval('public.tipos_combustible_id_seq'::regclass);


--
-- Name: usuarios id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios ALTER COLUMN id SET DEFAULT nextval('public.usuarios_id_seq'::regclass);


--
-- Name: actividad_equipos actividad_equipos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_equipos
    ADD CONSTRAINT actividad_equipos_pkey PRIMARY KEY (id);


--
-- Name: actividad_recursos actividad_recursos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_recursos
    ADD CONSTRAINT actividad_recursos_pkey PRIMARY KEY (id);


--
-- Name: actividades_proyecto actividades_proyecto_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividades_proyecto
    ADD CONSTRAINT actividades_proyecto_pkey PRIMARY KEY (id);


--
-- Name: alertas alertas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alertas
    ADD CONSTRAINT alertas_pkey PRIMARY KEY (id);


--
-- Name: catalogo_actividades catalogo_actividades_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalogo_actividades
    ADD CONSTRAINT catalogo_actividades_codigo_key UNIQUE (codigo);


--
-- Name: catalogo_actividades catalogo_actividades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalogo_actividades
    ADD CONSTRAINT catalogo_actividades_pkey PRIMARY KEY (id);


--
-- Name: categorias_repuestos categorias_repuestos_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categorias_repuestos
    ADD CONSTRAINT categorias_repuestos_nombre_key UNIQUE (nombre);


--
-- Name: categorias_repuestos categorias_repuestos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categorias_repuestos
    ADD CONSTRAINT categorias_repuestos_pkey PRIMARY KEY (id);


--
-- Name: centros_costo centros_costo_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.centros_costo
    ADD CONSTRAINT centros_costo_codigo_key UNIQUE (codigo);


--
-- Name: centros_costo centros_costo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.centros_costo
    ADD CONSTRAINT centros_costo_pkey PRIMARY KEY (id);


--
-- Name: clientes clientes_nit_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_nit_key UNIQUE (nit);


--
-- Name: clientes clientes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_pkey PRIMARY KEY (id);


--
-- Name: combustible_registros combustible_registros_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.combustible_registros
    ADD CONSTRAINT combustible_registros_pkey PRIMARY KEY (id);


--
-- Name: cotizaciones cotizaciones_numero_cotizacion_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT cotizaciones_numero_cotizacion_key UNIQUE (numero_cotizacion);


--
-- Name: cotizaciones cotizaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT cotizaciones_pkey PRIMARY KEY (id);


--
-- Name: documentos_empleado documentos_empleado_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_empleado
    ADD CONSTRAINT documentos_empleado_pkey PRIMARY KEY (id);


--
-- Name: documentos_equipo documentos_equipo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_equipo
    ADD CONSTRAINT documentos_equipo_pkey PRIMARY KEY (id);


--
-- Name: documentos_iso documentos_iso_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_iso
    ADD CONSTRAINT documentos_iso_codigo_key UNIQUE (codigo);


--
-- Name: documentos_iso documentos_iso_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_iso
    ADD CONSTRAINT documentos_iso_pkey PRIMARY KEY (id);


--
-- Name: empleados empleados_cedula_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.empleados
    ADD CONSTRAINT empleados_cedula_key UNIQUE (cedula);


--
-- Name: empleados empleados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.empleados
    ADD CONSTRAINT empleados_pkey PRIMARY KEY (id);


--
-- Name: equipos equipos_numero_serie_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_numero_serie_key UNIQUE (numero_serie);


--
-- Name: equipos equipos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_pkey PRIMARY KEY (id);


--
-- Name: equipos equipos_placa_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_placa_key UNIQUE (placa);


--
-- Name: fotos_mantenimiento fotos_mantenimiento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fotos_mantenimiento
    ADD CONSTRAINT fotos_mantenimiento_pkey PRIMARY KEY (id);


--
-- Name: logs_iso logs_iso_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logs_iso
    ADD CONSTRAINT logs_iso_pkey PRIMARY KEY (id);


--
-- Name: maestro_actividades_obra maestro_actividades_obra_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_actividades_obra
    ADD CONSTRAINT maestro_actividades_obra_nombre_key UNIQUE (nombre);


--
-- Name: maestro_actividades_obra maestro_actividades_obra_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_actividades_obra
    ADD CONSTRAINT maestro_actividades_obra_pkey PRIMARY KEY (id);


--
-- Name: maestro_materiales maestro_materiales_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_materiales
    ADD CONSTRAINT maestro_materiales_nombre_key UNIQUE (nombre);


--
-- Name: maestro_materiales maestro_materiales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_materiales
    ADD CONSTRAINT maestro_materiales_pkey PRIMARY KEY (id);


--
-- Name: maestro_proveedores maestro_proveedores_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_proveedores
    ADD CONSTRAINT maestro_proveedores_nombre_key UNIQUE (nombre);


--
-- Name: maestro_proveedores maestro_proveedores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.maestro_proveedores
    ADD CONSTRAINT maestro_proveedores_pkey PRIMARY KEY (id);


--
-- Name: mantenimiento_actividades mantenimiento_actividades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_actividades
    ADD CONSTRAINT mantenimiento_actividades_pkey PRIMARY KEY (id);


--
-- Name: mantenimiento_repuestos mantenimiento_repuestos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_repuestos
    ADD CONSTRAINT mantenimiento_repuestos_pkey PRIMARY KEY (id);


--
-- Name: mantenimientos mantenimientos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimientos
    ADD CONSTRAINT mantenimientos_pkey PRIMARY KEY (id);


--
-- Name: movimientos_inventario movimientos_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_pkey PRIMARY KEY (id);


--
-- Name: ordenes_trabajo ordenes_trabajo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ordenes_trabajo
    ADD CONSTRAINT ordenes_trabajo_pkey PRIMARY KEY (id);


--
-- Name: plantillas_actividades plantillas_actividades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plantillas_actividades
    ADD CONSTRAINT plantillas_actividades_pkey PRIMARY KEY (id);


--
-- Name: proveedores proveedores_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proveedores
    ADD CONSTRAINT proveedores_codigo_key UNIQUE (codigo);


--
-- Name: proveedores proveedores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proveedores
    ADD CONSTRAINT proveedores_pkey PRIMARY KEY (id);


--
-- Name: proyecto_actividades proyecto_actividades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyecto_actividades
    ADD CONSTRAINT proyecto_actividades_pkey PRIMARY KEY (id);


--
-- Name: proyecto_ordenes_compra proyecto_ordenes_compra_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyecto_ordenes_compra
    ADD CONSTRAINT proyecto_ordenes_compra_pkey PRIMARY KEY (id);


--
-- Name: proyectos proyectos_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyectos
    ADD CONSTRAINT proyectos_codigo_key UNIQUE (codigo);


--
-- Name: proyectos proyectos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyectos
    ADD CONSTRAINT proyectos_pkey PRIMARY KEY (id);


--
-- Name: recibos_obra recibos_obra_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_pkey PRIMARY KEY (id);


--
-- Name: registro_uso_equipos registro_uso_equipos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registro_uso_equipos
    ADD CONSTRAINT registro_uso_equipos_pkey PRIMARY KEY (id);


--
-- Name: repuestos repuestos_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repuestos
    ADD CONSTRAINT repuestos_codigo_key UNIQUE (codigo);


--
-- Name: repuestos repuestos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repuestos
    ADD CONSTRAINT repuestos_pkey PRIMARY KEY (id);


--
-- Name: tipos_combustible tipos_combustible_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipos_combustible
    ADD CONSTRAINT tipos_combustible_nombre_key UNIQUE (nombre);


--
-- Name: tipos_combustible tipos_combustible_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipos_combustible
    ADD CONSTRAINT tipos_combustible_pkey PRIMARY KEY (id);


--
-- Name: usuarios usuarios_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_email_key UNIQUE (email);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: idx_combustible_centro; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_combustible_centro ON public.combustible_registros USING btree (centro_costo_id);


--
-- Name: idx_combustible_equipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_combustible_equipo ON public.combustible_registros USING btree (equipo_id);


--
-- Name: idx_combustible_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_combustible_fecha ON public.combustible_registros USING btree (fecha);


--
-- Name: idx_documentos_iso_centro_costo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_documentos_iso_centro_costo ON public.documentos_iso USING btree (centro_costo_id);


--
-- Name: idx_documentos_iso_codigo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_documentos_iso_codigo ON public.documentos_iso USING btree (codigo);


--
-- Name: idx_documentos_iso_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_documentos_iso_tipo ON public.documentos_iso USING btree (tipo);


--
-- Name: idx_fotos_actividad; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fotos_actividad ON public.fotos_mantenimiento USING btree (actividad_id);


--
-- Name: idx_fotos_mantenimiento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fotos_mantenimiento ON public.fotos_mantenimiento USING btree (mantenimiento_id);


--
-- Name: idx_mantenimiento_repuestos; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mantenimiento_repuestos ON public.mantenimiento_repuestos USING btree (mantenimiento_id);


--
-- Name: idx_movimientos_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimientos_fecha ON public.movimientos_inventario USING btree (created_at);


--
-- Name: idx_movimientos_repuesto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_movimientos_repuesto ON public.movimientos_inventario USING btree (repuesto_id);


--
-- Name: idx_proveedores_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_proveedores_nombre ON public.proveedores USING btree (nombre);


--
-- Name: idx_proveedores_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_proveedores_tipo ON public.proveedores USING btree (tipo_servicio);


--
-- Name: idx_repuestos_codigo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_repuestos_codigo ON public.repuestos USING btree (codigo);


--
-- Name: idx_repuestos_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_repuestos_nombre ON public.repuestos USING btree (nombre);


--
-- Name: actividad_equipos actividad_equipos_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_equipos
    ADD CONSTRAINT actividad_equipos_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES public.actividades_proyecto(id) ON DELETE CASCADE;


--
-- Name: actividad_equipos actividad_equipos_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_equipos
    ADD CONSTRAINT actividad_equipos_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id) ON DELETE SET NULL;


--
-- Name: actividad_equipos actividad_equipos_operador_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_equipos
    ADD CONSTRAINT actividad_equipos_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES public.empleados(id) ON DELETE SET NULL;


--
-- Name: actividad_recursos actividad_recursos_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_recursos
    ADD CONSTRAINT actividad_recursos_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES public.proyecto_actividades(id) ON DELETE CASCADE;


--
-- Name: actividad_recursos actividad_recursos_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_recursos
    ADD CONSTRAINT actividad_recursos_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id) ON DELETE SET NULL;


--
-- Name: actividad_recursos actividad_recursos_operario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad_recursos
    ADD CONSTRAINT actividad_recursos_operario_id_fkey FOREIGN KEY (operario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: actividades_proyecto actividades_proyecto_proyecto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividades_proyecto
    ADD CONSTRAINT actividades_proyecto_proyecto_id_fkey FOREIGN KEY (proyecto_id) REFERENCES public.proyectos(id) ON DELETE CASCADE;


--
-- Name: centros_costo centros_costo_padre_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.centros_costo
    ADD CONSTRAINT centros_costo_padre_id_fkey FOREIGN KEY (padre_id) REFERENCES public.centros_costo(id);


--
-- Name: combustible_registros combustible_registros_centro_costo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.combustible_registros
    ADD CONSTRAINT combustible_registros_centro_costo_id_fkey FOREIGN KEY (centro_costo_id) REFERENCES public.centros_costo(id);


--
-- Name: combustible_registros combustible_registros_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.combustible_registros
    ADD CONSTRAINT combustible_registros_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.usuarios(id);


--
-- Name: combustible_registros combustible_registros_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.combustible_registros
    ADD CONSTRAINT combustible_registros_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id) ON DELETE CASCADE;


--
-- Name: combustible_registros combustible_registros_tipo_combustible_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.combustible_registros
    ADD CONSTRAINT combustible_registros_tipo_combustible_id_fkey FOREIGN KEY (tipo_combustible_id) REFERENCES public.tipos_combustible(id);


--
-- Name: cotizaciones cotizaciones_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT cotizaciones_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- Name: cotizaciones cotizaciones_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizaciones
    ADD CONSTRAINT cotizaciones_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id);


--
-- Name: documentos_empleado documentos_empleado_empleado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_empleado
    ADD CONSTRAINT documentos_empleado_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES public.empleados(id) ON DELETE CASCADE;


--
-- Name: documentos_equipo documentos_equipo_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_equipo
    ADD CONSTRAINT documentos_equipo_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id) ON DELETE CASCADE;


--
-- Name: documentos_iso documentos_iso_centro_costo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_iso
    ADD CONSTRAINT documentos_iso_centro_costo_id_fkey FOREIGN KEY (centro_costo_id) REFERENCES public.centros_costo(id);


--
-- Name: documentos_iso documentos_iso_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.documentos_iso
    ADD CONSTRAINT documentos_iso_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.usuarios(id);


--
-- Name: equipos equipos_centro_costo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_centro_costo_id_fkey FOREIGN KEY (centro_costo_id) REFERENCES public.centros_costo(id);


--
-- Name: fotos_mantenimiento fotos_mantenimiento_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fotos_mantenimiento
    ADD CONSTRAINT fotos_mantenimiento_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES public.mantenimiento_actividades(id) ON DELETE CASCADE;


--
-- Name: fotos_mantenimiento fotos_mantenimiento_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fotos_mantenimiento
    ADD CONSTRAINT fotos_mantenimiento_mantenimiento_id_fkey FOREIGN KEY (mantenimiento_id) REFERENCES public.mantenimientos(id) ON DELETE CASCADE;


--
-- Name: logs_iso logs_iso_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logs_iso
    ADD CONSTRAINT logs_iso_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id);


--
-- Name: mantenimiento_actividades mantenimiento_actividades_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_actividades
    ADD CONSTRAINT mantenimiento_actividades_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES public.plantillas_actividades(id);


--
-- Name: mantenimiento_actividades mantenimiento_actividades_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_actividades
    ADD CONSTRAINT mantenimiento_actividades_mantenimiento_id_fkey FOREIGN KEY (mantenimiento_id) REFERENCES public.mantenimientos(id) ON DELETE CASCADE;


--
-- Name: mantenimiento_repuestos mantenimiento_repuestos_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_repuestos
    ADD CONSTRAINT mantenimiento_repuestos_mantenimiento_id_fkey FOREIGN KEY (mantenimiento_id) REFERENCES public.mantenimientos(id) ON DELETE CASCADE;


--
-- Name: mantenimiento_repuestos mantenimiento_repuestos_repuesto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimiento_repuestos
    ADD CONSTRAINT mantenimiento_repuestos_repuesto_id_fkey FOREIGN KEY (repuesto_id) REFERENCES public.repuestos(id);


--
-- Name: mantenimientos mantenimientos_centro_costo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimientos
    ADD CONSTRAINT mantenimientos_centro_costo_id_fkey FOREIGN KEY (centro_costo_id) REFERENCES public.centros_costo(id);


--
-- Name: mantenimientos mantenimientos_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mantenimientos
    ADD CONSTRAINT mantenimientos_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id);


--
-- Name: movimientos_inventario movimientos_inventario_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.usuarios(id);


--
-- Name: movimientos_inventario movimientos_inventario_mantenimiento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_mantenimiento_id_fkey FOREIGN KEY (mantenimiento_id) REFERENCES public.mantenimientos(id);


--
-- Name: movimientos_inventario movimientos_inventario_repuesto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_repuesto_id_fkey FOREIGN KEY (repuesto_id) REFERENCES public.repuestos(id);


--
-- Name: ordenes_trabajo ordenes_trabajo_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ordenes_trabajo
    ADD CONSTRAINT ordenes_trabajo_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id);


--
-- Name: ordenes_trabajo ordenes_trabajo_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ordenes_trabajo
    ADD CONSTRAINT ordenes_trabajo_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id);


--
-- Name: proyecto_actividades proyecto_actividades_proyecto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyecto_actividades
    ADD CONSTRAINT proyecto_actividades_proyecto_id_fkey FOREIGN KEY (proyecto_id) REFERENCES public.proyectos(id) ON DELETE CASCADE;


--
-- Name: proyecto_ordenes_compra proyecto_ordenes_compra_proyecto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyecto_ordenes_compra
    ADD CONSTRAINT proyecto_ordenes_compra_proyecto_id_fkey FOREIGN KEY (proyecto_id) REFERENCES public.proyectos(id) ON DELETE CASCADE;


--
-- Name: proyectos proyectos_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proyectos
    ADD CONSTRAINT proyectos_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE SET NULL;


--
-- Name: recibos_obra recibos_obra_actividad_obra_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_actividad_obra_id_fkey FOREIGN KEY (actividad_obra_id) REFERENCES public.maestro_actividades_obra(id) ON DELETE SET NULL;


--
-- Name: recibos_obra recibos_obra_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id) ON DELETE SET NULL;


--
-- Name: recibos_obra recibos_obra_material_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_material_id_fkey FOREIGN KEY (material_id) REFERENCES public.maestro_materiales(id) ON DELETE SET NULL;


--
-- Name: recibos_obra recibos_obra_operador_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES public.empleados(id) ON DELETE SET NULL;


--
-- Name: recibos_obra recibos_obra_proveedor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES public.maestro_proveedores(id) ON DELETE SET NULL;


--
-- Name: recibos_obra recibos_obra_proyecto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recibos_obra
    ADD CONSTRAINT recibos_obra_proyecto_id_fkey FOREIGN KEY (proyecto_id) REFERENCES public.proyectos(id) ON DELETE SET NULL;


--
-- Name: registro_uso_equipos registro_uso_equipos_actividad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registro_uso_equipos
    ADD CONSTRAINT registro_uso_equipos_actividad_id_fkey FOREIGN KEY (actividad_id) REFERENCES public.actividades_proyecto(id) ON DELETE SET NULL;


--
-- Name: registro_uso_equipos registro_uso_equipos_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registro_uso_equipos
    ADD CONSTRAINT registro_uso_equipos_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id) ON DELETE CASCADE;


--
-- Name: repuestos repuestos_categoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repuestos
    ADD CONSTRAINT repuestos_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES public.categorias_repuestos(id);


--
-- Name: repuestos repuestos_proveedor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repuestos
    ADD CONSTRAINT repuestos_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES public.proveedores(id);


--
-- Name: usuarios usuarios_empleado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_empleado_id_fkey FOREIGN KEY (empleado_id) REFERENCES public.empleados(id);


--
-- PostgreSQL database dump complete
--

\unrestrict CkTlTkHdGvakV7Aq8UhRpYWLliqOw4bl2fY2JBD9lga3fteRPsNW7e3tYaSFaYl

