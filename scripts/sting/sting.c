/* O desenhista dos stings e das animações da logo da NeuroDynamics.
   Lê a geometria oficial (geometria.py), desenha quadro a quadro e escreve vídeo cru na saída.

   Uso: sting <geometria.bin> <cena> <completa|curta> <largura> <altura> <fundo> <saida> [quadro]
     cena:  traco ponto cursor recuo foco | pulso recolhe respira mergulho | pulso-simbolo respira-simbolo mergulho-simbolo
     fundo: preto verde branco
     saida: yuv (yuv420p10le), yuv8 (yuv420p) ou alfa (rgba64le, tinta sem fundo)
   Coordenadas do mundo: as unidades do SVG da logo. Símbolo em 0..264, logo inteira em 0..1552.77. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>

#define FPS 60
#define NP 1200
#define LOGO_W 1552.77
#define TXT0 344.0
#define PI 3.14159265358979
typedef struct { int n; float *p; } Cont;
typedef struct { int n; Cont *c; float x0, x1; } Grupo;
static int N, NG, NS, NL; static float RES, FOLGA, COMP, *CAMI, *LARG, *D1, *S1, *D2, *S2, *DCAN, *DMAR, *Q; static Grupo *G;
static int W, H; static double Z1;  /* Z1: pixels por unidade com a logo parada */

static double lim(double x, double a, double b) { return x < a ? a : x > b ? b : x; }
static double faixa(double t, double a, double b) { return lim((t - a) / (b - a), 0, 1); }
static double mix(double a, double b, double k) { return a + (b - a) * k; }
static double suave(double x) { return x * x * x * (x * (6 * x - 15) + 10); }                   /* sai e chega parado */
static double chega(double x) { return x >= 1 ? 1 : (1 - pow(2, -10 * x)) / (1 - pow(2, -10)); } /* rápido, e assenta */
static double inoutk(double x, double k) { double a = pow(x, k), b = pow(1 - x, k); return a / (a + b); }
static double inout(double x) { return inoutk(x, 3.2); }

static void ler(const char *arq) {
  FILE *f = fopen(arq, "rb"); if (!f) { perror(arq); exit(1); }
  int c[5]; float r[3]; int np;
  if (fread(c, 4, 5, f) != 5 || fread(r, 4, 3, f) != 3) exit(1);
  N = c[0]; np = c[1]; NG = c[2]; NS = c[3]; NL = c[4]; RES = r[0]; FOLGA = r[1]; COMP = r[2];
  if (np != NP) exit(1);
  CAMI = malloc(NP * 8); LARG = malloc(NP * 4);
  size_t ok = fread(CAMI, 8, NP, f) + fread(LARG, 4, NP, f);
  float **cs[7] = {&D1, &S1, &D2, &S2, &DCAN, &DMAR, &Q};
  for (int i = 0; i < 7; i++) { *cs[i] = malloc(4L * N * N); ok += fread(*cs[i], 4, (size_t)N * N, f); }
  G = calloc(NG, sizeof *G);
  for (int g = 0; g < NG; g++) {
    ok += fread(&G[g].n, 4, 1, f); G[g].c = calloc(G[g].n, sizeof(Cont)); G[g].x0 = 1e9; G[g].x1 = -1e9;
    for (int i = 0; i < G[g].n; i++) {
      Cont *k = &G[g].c[i]; ok += fread(&k->n, 4, 1, f); k->p = malloc(8L * k->n); ok += fread(k->p, 8, k->n, f);
      for (int j = 0; j < k->n; j++) { G[g].x0 = fminf(G[g].x0, k->p[2*j]); G[g].x1 = fmaxf(G[g].x1, k->p[2*j]); }
    }
  }
  fclose(f); (void)ok;
}

/* a câmera: centro no mundo, pixels por unidade e giro */
typedef struct { double cx, cy, z, g; } Cam;
typedef struct { double a, b, c, d, e, f; } Mat;  /* px = a x + c y + e ; py = b x + d y + f */
static Mat mat(Cam v) { double s = sin(v.g) * v.z, k = cos(v.g) * v.z; Mat m = {k, s, -s, k, W/2.0 - (k*v.cx - s*v.cy), H/2.0 - (s*v.cx + k*v.cy)}; return m; }
static Mat mover(Mat m, double dx, double dy) { m.e += m.a*dx + m.c*dy; m.f += m.b*dx + m.d*dy; return m; }
static Mat escalar(Mat m, double k, double x, double y) { m = mover(m, x*(1-k), y*(1-k)); m.a *= k; m.b *= k; m.c *= k; m.d *= k; return m; }

/* preenchimento por área com sinal: borda exata, sem serrilhado */
typedef struct { float *ac; int x0, y0, x1, y1; } Tela;   /* ac: (W+2)*H, com a caixa suja */
static void limpar(Tela *t) { if (t->x1 >= t->x0) for (int y = t->y0; y <= t->y1; y++) memset(t->ac + (size_t)y*(W+2) + t->x0, 0, 4L*(t->x1 - t->x0 + 3 > W+2-t->x0 ? W+2-t->x0 : t->x1 - t->x0 + 3)); t->x0 = W; t->y0 = H; t->x1 = t->y1 = -1; }
static void trecho(Tela *t, double x0, double y0, double x1, double y1) { /* já dentro de 0..W em x */
  if (y0 == y1) return;
  double dir = 1; if (y0 > y1) { double k; k = x0; x0 = x1; x1 = k; k = y0; y0 = y1; y1 = k; dir = -1; }
  if (y1 <= 0 || y0 >= H) return;
  double dx = (x1 - x0) / (y1 - y0), x = x0; if (y0 < 0) { x -= y0*dx; y0 = 0; } if (y1 > H) y1 = H;
  for (int y = (int)y0; y < (int)ceil(y1); y++) {
    float *l = t->ac + (size_t)y*(W+2); double dy = fmin(y+1, y1) - fmax(y, y0), xn = x + dx*dy, d = dy*dir;
    double a = lim(x < xn ? x : xn, 0, W), b = lim(x < xn ? xn : x, 0, W); double af = floor(a); int ai = (int)af; int bi = (int)ceil(b);
    if (bi <= ai + 1) { double m = .5*(a+b) - af; l[ai] += d - d*m; l[ai+1] += d*m; }
    else {
      double s = 1/(b-a), xf = a-af, a0 = .5*s*(1-xf)*(1-xf), x1f = b - bi + 1, am = .5*s*x1f*x1f;
      l[ai] += d*a0;
      if (bi == ai + 2) l[ai+1] += d*(1 - a0 - am);
      else { double a1 = s*(1.5 - xf); l[ai+1] += d*(a1 - a0); for (int i = ai+2; i < bi-1; i++) l[i] += d*s; double a2 = a1 + (bi-ai-3)*s; l[bi-1] += d*(1 - a2 - am); }
      l[bi] += d*am;
    }
    x = xn;
  }
}
static void linha(Tela *t, double x0, double y0, double x1, double y1) {
  int a = (int)floor(lim(fmin(x0, x1), 0, W)), b = (int)ceil(lim(fmax(x0, x1), 0, W)), c = (int)lim(floor(fmin(y0, y1)), 0, H-1), d = (int)lim(ceil(fmax(y0, y1)), 0, H-1);
  if (fmax(y0, y1) > 0 && fmin(y0, y1) < H) { if (a < t->x0) t->x0 = a; if (b > t->x1) t->x1 = b; if (c < t->y0) t->y0 = c; if (d > t->y1) t->y1 = d; }
  /* divide nas margens da tela, para a parte de fora contar inteira na coluna da borda */
  double cs[4] = {0, 1, 1, 1}; int n = 1;
  if (x0 != x1) { double k0 = (0 - x0)/(x1 - x0), k1 = (W - x0)/(x1 - x0); if (k0 > k1) { double k = k0; k0 = k1; k1 = k; } if (k0 > 0 && k0 < 1) cs[n++] = k0; if (k1 > 0 && k1 < 1) cs[n++] = k1; }
  cs[n] = 1;
  for (int i = 0; i < n; i++) {
    double xa = x0 + (x1-x0)*cs[i], ya = y0 + (y1-y0)*cs[i], xb = x0 + (x1-x0)*cs[i+1], yb = y0 + (y1-y0)*cs[i+1];
    trecho(t, lim(xa, 0, W), ya, lim(xb, 0, W), yb);
  }
}
static void grupo(Tela *t, Mat m, int g) {
  for (int i = 0; i < G[g].n; i++) {
    Cont *k = &G[g].c[i]; double px = 0, py = 0;
    for (int j = 0; j <= k->n; j++) { int q = j % k->n; double x = k->p[2*q], y = k->p[2*q+1], X = m.a*x + m.c*y + m.e, Y = m.b*x + m.d*y + m.f; if (j) linha(t, px, py, X, Y); px = X; py = Y; }
  }
}
static void retangulo(Tela *t, Mat m, double x0, double y0, double x1, double y1, double r, double rbe) {  /* rbe: o canto de baixo à esquerda */
  double px = 0, py = 0; int n = 48; double ra[4] = {r, rbe, r, r};
  double cx[4] = {x1-r, x0+rbe, x0+r, x1-r}, cy[4] = {y1-r, y1-rbe, y0+r, y0+r};
  for (int k = 0; k <= 4*(n+1); k++) { int q = (k/(n+1)) % 4, i = k % (n+1); double a = (q + (double)i/n)*PI/2, x = cx[q] + ra[q]*cos(a), y = cy[q] + ra[q]*sin(a), X = m.a*x + m.c*y + m.e, Y = m.b*x + m.d*y + m.f; if (k) linha(t, px, py, X, Y); px = X; py = Y; }
}
/* soma as áreas e entrega a cobertura em fn(x, y, cobertura) */
#define VARRER(T, CORPO) do { for (int y = (T)->y0; y <= (T)->y1; y++) { float *l_ = (T)->ac + (size_t)y*(W+2); double ac_ = 0; int xm_ = (T)->x1 + 1 < W ? (T)->x1 + 1 : W - 1; \
    for (int x = (T)->x0; x <= xm_; x++) { ac_ += l_[x]; double c = fabs(ac_); if (c > 1) c = 1; if (c > 0.0005) { CORPO } } } } while (0)

typedef struct { float *tinta, *cor; Tela t, t2; int x0, y0, x1, y1; } Quadro;  /* tinta: a cor da logo; cor: o acento */
static void sujar(Quadro *q, Tela *t) { if (t->x1 < t->x0) return; if (t->x0 < q->x0) q->x0 = t->x0; if (t->y0 < q->y0) q->y0 = t->y0; int a = t->x1 + 1 < W ? t->x1 + 1 : W-1; if (a > q->x1) q->x1 = a; if (t->y1 > q->y1) q->y1 = t->y1; }
static double campo(const float *f, double x, double y) {
  double u = (x + FOLGA)*RES - .5, v = (y + FOLGA)*RES - .5; u = lim(u, 0, N - 1.001); v = lim(v, 0, N - 1.001);
  int i = (int)u, j = (int)v; double a = u - i, b = v - j; const float *p = f + (size_t)j*N + i;
  return (p[0]*(1-a) + p[1]*a)*(1-b) + (p[N]*(1-a) + p[N+1]*a)*b;
}
static void volta(Mat m, double *A, double *B, double *C, double *D, double *E, double *F) { double k = m.a*m.d - m.b*m.c; *A = m.d/k; *B = -m.b/k; *C = -m.c/k; *D = m.a/k; *E = -(*A*m.e + *C*m.f); *F = -(*B*m.e + *D*m.f); }
#define SOBRE(buf, v) do { float *p_ = (buf) + (size_t)y*W + x; double v_ = (v); *p_ = (float)(*p_*(1 - v_) + v_); } while (0)

/* o símbolo oficial (as quatro peças) */
static void simbolo(Quadro *q, Mat m, double op) { limpar(&q->t); for (int g = 0; g < NS; g++) grupo(&q->t, m, g); sujar(q, &q->t); VARRER(&q->t, SOBRE(q->tinta, c*op);); }
static void letra(Quadro *q, Mat m, int i, double op) { if (op <= 0) return; limpar(&q->t); grupo(&q->t, m, NS + i); sujar(q, &q->t); VARRER(&q->t, SOBRE(q->tinta, c*op);); } /* i = NL é o ® */
static void nome(Quadro *q, Mat m, double op) { for (int i = 0; i <= NL; i++) letra(q, m, i, op); }
/* o nome se descobre da esquerda para a direita: r de 0 (nada) a 1 (inteiro), com um passo curto para o lugar */
static void nome_abre(Quadro *q, Mat m, double r) {
  if (r <= 0) return; double dx = -34*(1 - r), borda = mix(TXT0 - 40, LOGO_W + 4, r); Mat k = mover(m, dx, 0); double X = m.a*borda + m.e, X0 = m.a*292 + m.e; limpar(&q->t);
  for (int i = 0; i <= NL; i++) if (G[NS+i].x0 + dx < borda) grupo(&q->t, k, NS + i);
  sujar(q, &q->t); VARRER(&q->t, double v = lim(X - x, 0, 1)*lim(x + 1 - X0, 0, 1)*c; if (v > 0) SOBRE(q->tinta, v););
}
/* o símbolo em construção. enche: até que distância do canal o quadrado já tem tinta;
   abre: 0 é a onda cheia de tinta, 1 é a onda aberta (oficial); cauda e cabeca: o trecho da onda que está traçado; cantos: 1 é o quadrado oficial, 0 é um círculo */
typedef struct { double enche, abre, cabeca, cauda, cantos, corte; } Forma;
static void no_caminho(double s, double *x, double *y) { double u = lim(s/COMP, 0, 1)*(NP-1); int i = (int)fmin(u, NP-2); u -= i; *x = mix(CAMI[2*i], CAMI[2*i+2], u); *y = mix(CAMI[2*i+1], CAMI[2*i+3], u); }
static double meia(double s) { double u = lim(s/COMP, 0, 1)*(NP-1); return LARG[(int)u]; }
static void forma(Quadro *q, Mat m, Forma f, float *buf, double op) {
  double A, B, C, D, E, F; volta(m, &A, &B, &C, &D, &E, &F); double z = hypot(m.a, m.b);
  double hx, hy, tx, ty; no_caminho(f.cabeca, &hx, &hy); no_caminho(f.cauda, &tx, &ty); int parcial = f.cabeca < COMP || f.cauda > 0;
  limpar(&q->t); for (int g = 0; g < NS; g++) grupo(&q->t, m, g);
  limpar(&q->t2); retangulo(&q->t2, m, 0, 0, 264, 264, mix(132, 26.7, f.cantos), mix(132, 24.4, f.cantos)); sujar(q, &q->t2);
  for (int y = q->t2.y0; y <= q->t2.y1; y++) {
    float *l1 = q->t.ac + (size_t)y*(W+2), *l2 = q->t2.ac + (size_t)y*(W+2); double a1 = 0, a2 = 0; int xm = q->t2.x1 + 1 < W ? q->t2.x1 + 1 : W-1;
    int xi = q->t.x0 < q->t2.x0 ? q->t.x0 : q->t2.x0;
    for (int x = xi; x <= xm; x++) {
      a1 += l1[x]; a2 += l2[x]; double s = fmin(fabs(a1), 1), t = fmin(fabs(a2), 1); if (s < .0005 && t < .0005) continue;
      double wx = A*(x+.5) + C*(y+.5) + E, wy = B*(x+.5) + D*(y+.5) + F, v = 0;
      if (f.cantos < 1) s *= t;
      double dc = campo(DCAN, wx, wy);
      if (s > 0) { double k = 1; if (f.enche < 400) k = lim((f.enche - dc)*z + .5, 0, 1); v += s*k; }
      if (f.abre < 1) {
        double canal = lim(t - s, 0, 1);
        if (canal > 0 && fmin(campo(D1, wx, wy), campo(D2, wx, wy)) < 14) {
          double k = lim((campo(Q, wx, wy) - f.abre)*LARG[NP/2]*z + (f.abre > 0 ? .5 : 1), 0, 1);
          if (parcial) {
            double s1 = campo(S1, wx, wy), s2 = campo(S2, wx, wy), r = -1e9;  /* r: quanto o ponto está para dentro do traço */
            if (f.cabeca < COMP) r = fmax(r, meia(f.cabeca) - hypot(wx - hx, wy - hy));
            if (f.cauda > 0) r = fmax(r, meia(f.cauda) - hypot(wx - tx, wy - ty));
            if (s1 <= f.cabeca && s1 >= f.cauda) r = fmax(r, meia(s1) - campo(D1, wx, wy));
            if (s2 <= f.cabeca && s2 >= f.cauda) r = fmax(r, meia(s2) - campo(D2, wx, wy));
            k *= lim((r + .3)*z + .5, 0, 1);
          }
          v += canal*k;
        }
      }
      if (v > 0) { v = fmin(v, 1)*op; if (f.corte > 0) { double X0 = m.a*(132 - f.corte) + m.e, X1 = m.a*(132 + f.corte) + m.e; v *= lim(x+1-X0, 0, 1)*lim(X1-x, 0, 1); } SOBRE(buf, v); }
    }
  }
}
static const Forma PRONTO = {1e3, 1, 1e9, -1e9, 1, 0};
static void barra(Quadro *q, Mat m, double x0, double y0, double x1, double y1, float *buf, double op) { if (op <= 0) return; limpar(&q->t); retangulo(&q->t, m, x0, y0, x1, y1, 0, 0); sujar(q, &q->t); VARRER(&q->t, SOBRE(buf, c*op);); }

static void desfocar(Quadro *q, float *b, double s) { /* três médias móveis em cada eixo, perto de uma gaussiana */
  if (s < .4) return; int r = (int)round(s*1.0), g = 3*r + 2; q->x0 = q->x0 - g < 0 ? 0 : q->x0 - g; q->y0 = q->y0 - g < 0 ? 0 : q->y0 - g; q->x1 = q->x1 + g >= W ? W-1 : q->x1 + g; q->y1 = q->y1 + g >= H ? H-1 : q->y1 + g;
  if (r < 1) r = 1; int nx = q->x1 - q->x0 + 1, ny = q->y1 - q->y0 + 1, nm = nx > ny ? nx : ny; double *a = malloc(8L*(nm+1)); float *t = malloc(4L*nm);
  for (int e = 0; e < 2; e++) { int n = e ? ny : nx, l = e ? nx : ny; size_t st = e ? W : 1, sl = e ? 1 : W;
    for (int i = 0; i < l; i++) { float *p = b + (size_t)q->y0*W + q->x0 + sl*i; for (int k = 0; k < n; k++) t[k] = p[st*k];
      for (int v = 0; v < 3; v++) { a[0] = 0; for (int k = 0; k < n; k++) a[k+1] = a[k] + t[k]; for (int k = 0; k < n; k++) { int i0 = k-r < 0 ? 0 : k-r, i1 = k+r+1 > n ? n : k+r+1; t[k] = (float)((a[i1]-a[i0])/(2*r+1)); } }
      for (int k = 0; k < n; k++) p[st*k] = t[k]; } }
  free(a); free(t);
}

/* ---- as cenas ---- */
typedef struct { const char *nome; double dur[2]; int laco; void (*f)(Quadro *, double, int); double parado[2][2]; int sub; double fim; } Cena;  /* parado: a logo quieta; fim: nos laços, daí em diante o quadro é o primeiro */
static Cam FIM(void) { Cam c = {LOGO_W/2, 132, Z1, 0}; return c; }
static int SO; /* só o símbolo, maior, no centro */
static Cam CASA(void) { Cam c = FIM(); if (SO) { c.cx = 132; c.z = fmin(W, H)*.27/264; } return c; }
static Cam SIMB(double k) { Cam c = {132, 132, Z1*k, 0}; return c; }
static Cam entre(Cam a, Cam b, double k) { Cam c = {mix(a.cx, b.cx, k), mix(a.cy, b.cy, k), a.z*pow(b.z/a.z, k), mix(a.g, b.g, k)}; return c; }
#define GRANDE 1.5

/* Traço: a onda se desenha, o quadrado se abre em volta dela, o nome se descobre. Na saída, o quadrado
   fecha na onda e a onda vai embora pela outra ponta */
static void traco(Quadro *q, double t, int c) {
  static const double K[2][10] = {{.25, 1.35, 1.32, 1.92, 1.70, 2.55, 4.25, 4.75, 4.60, 5.25}, {.08, .68, .66, 1.02, .84, 1.32, 2.32, 2.58, 2.50, 2.84}};
  const double *k = K[c]; if (t < k[0] || t >= k[9]) return;
  double ab = inout(faixa(t, k[2], k[3]))*(1 - inout(faixa(t, k[6] + .1*(k[7]-k[6]), k[7]))), an = inout(faixa(t, k[4], k[5]))*(1 - inout(faixa(t, k[6], k[7] + .1*(k[9]-k[7]))));
  Mat m = mat(entre(SIMB(GRANDE), FIM(), an)); Forma f = PRONTO;
  f.cabeca = t < k[1] ? COMP*mix(.012, 1, inoutk(faixa(t, k[0], k[1]), 2.1)) : 1e9; if (t > k[8]) f.cauda = (COMP + 14)*inoutk(faixa(t, k[8], k[9]), 1.9);
  f.abre = ab; f.enche = ab <= 0 ? -5 : ab >= 1 ? 1e3 : ab*102; forma(q, m, f, q->tinta, 1);
  nome_abre(q, m, inout(faixa(t, k[4] + .12*(k[5]-k[4]), k[5]))*(1 - inout(faixa(t, k[6] - .06, k[6] + .7*(k[7]-k[6])))));
}
/* Ponto: um ponto cresce e vira o símbolo; no fim, volta a ser ponto */
static void ponto(Quadro *q, double t, int c) {
  static const double K[2][9] = {{.30, .62, 1.05, 1.80, 1.55, 2.30, 4.40, 4.95, 5.15}, {.10, .26, .42, .92, .78, 1.26, 2.40, 2.76, 2.86}};
  const double *k = K[c]; if (t < k[0] || t >= k[8]) return;
  double p0 = LARG[NP/2]/132, nasce = chega(faixa(t, k[0], k[1])), cresce = inout(faixa(t, k[2], k[3])), sai = inout(faixa(t, k[6], k[7])), some = suave(faixa(t, k[7]-.04, k[8]));
  double g = cresce*(1 - sai), an = inout(faixa(t, k[4], k[5]))*(1 - sai), e = p0*nasce*(1 - some)*pow(1/p0, g);
  if (e < 1e-4) return;
  Mat m = mat(entre(SIMB(GRANDE), FIM(), an)), ms = escalar(m, e, 132, 132); Forma f = PRONTO; f.cantos = lim((g - .25)/.75, 0, 1); f.cantos = suave(f.cantos); f.abre = suave(faixa(g, .45, 1));
  double cor = 1 - suave(faixa(g, .02, .5));
  if (cor < 1) forma(q, ms, f, q->tinta, 1);
  if (cor > 0) forma(q, ms, f, q->cor, cor);
  for (int i = 0; i <= NL; i++) { double a = k[4] + .30*(k[5]-k[4]) + (k[5]-k[4])*.055*i, b = k[6] - .16 + .009*(NL - i); letra(q, m, i, suave(faixa(t, a, a + .3*(k[5]-k[4])))*(1 - suave(faixa(t, b, b + .12)))); }
}
/* Cursor: pisca, abre no símbolo, digita o nome; no fim, apaga e fecha */
static void cursor(Quadro *q, double t, int c) {
  static const double K[2][9] = {{.30, 1.05, 1.55, 1.70, 2.45, 3.95, 4.33, 4.62, 4.85}, {.10, .40, .74, .80, 1.24, 2.28, 2.50, 2.68, 2.80}};
  const double *k = K[c]; if (t < k[0] || t >= k[8]) return;
  const double LC = 9, X0 = 300; double abre = inout(faixa(t, k[1], k[2])), fecha = inout(faixa(t, k[6], k[7])), g = abre*(1 - fecha);
  int letras = t < k[3] ? 0 : t < k[5] ? (int)fmin(NL + 1, floor((t - k[3])/(k[4]-k[3])*(NL + 1)) + 1) : (int)fmax(0, NL + 1 - floor((t - k[5])/(k[6]-k[5])*(NL + 2)));
  /* o quadro acompanha o texto: anda junto com o cursor */
  double an = inout(faixa(t, k[2] - .12*(k[2]-k[1]), k[4]))*(1 - inout(faixa(t, k[5], k[6])));
  Mat m = mat(entre(SIMB(1.0), FIM(), an));
  if (g < .001) { double pisca = 1; if (!c && t < k[1]) { double u = t - k[0]; pisca = u < .30 ? 1 : u < .52 ? 0 : 1; } if (t > k[7]) pisca = t < k[7] + .6*(k[8]-k[7]); barra(q, m, 132 - LC/2, 0, 132 + LC/2, 264, q->cor, pisca); return; }
  Forma f = PRONTO; f.corte = g >= .9995 ? 0 : mix(LC/2, 133, g); f.abre = suave(faixa(g, .55, 1)); double cor = 1 - suave(faixa(g, 0, .35));
  forma(q, m, f, q->tinta, 1); if (cor > 0) forma(q, m, f, q->cor, cor);
  for (int i = 0; i < letras; i++) letra(q, m, i, 1);
  /* o cursor de texto: anda por letra, com um passo curto, e pisca uma vez depois de digitar */
  double ap = c ? .30 : .85; if (t >= k[2] - .05 && t < k[6]) {
    double x = letras == 0 ? X0 + 14 : letras > NL ? G[NS+NL].x1 + 26 : G[NS+letras-1].x1 + 13; int on = 1;
    if (t > k[4] && t < k[5]) { double u = t - k[4]; on = u < ap*.45 || (u > ap*.8 && u < ap*1.25); }
    if (on) barra(q, m, x, 47, x + LC, 217, q->cor, 1);
  }
}
/* Recuo: a câmera começa dentro da onda (o quadro limpo é o vão dela) e recua até a logo inteira */
static Cam recuar(double g) {
  double cx = 148.5, cy = 160.5, zi = hypot(W, H)/2/11.0, z = zi*pow(Z1/zi, g), k = (1/z - 1/zi)/(1/Z1 - 1/zi);
  Cam c = {mix(cx, LOGO_W/2, k), mix(cy, 132, k), z, -.62*(1 - suave(g))}; return c;
}
static void recuo(Quadro *q, double t, int c) {
  static const double K[2][4] = {{.20, 2.60, 4.10, 4.75}, {.02, 1.35, 2.35, 2.78}};
  const double *k = K[c]; double a = faixa(t, k[0], k[1]), s = faixa(t, k[2], k[3]); if (a <= 0 || s >= 1) return;
  double g = (1 - pow(1 - a, 3.4))*(1 - pow(s, 2.6)); Mat m = mat(recuar(g)); simbolo(q, m, 1); nome(q, m, 1);
}
/* Foco: a logo entra em foco e sai do mesmo jeito, menor */
static void foco(Quadro *q, double t, int c) {
  static const double K[2][4] = {{.30, 1.60, 3.45, 3.95}, {.08, .72, 1.75, 2.10}};
  const double *k = K[c]; double a = faixa(t, k[0], k[1]), s = faixa(t, k[2], k[3]); if (a <= 0 || s >= 1) return;
  double e = 1 - pow(1 - a, 3.2), f = s*s*(3 - 2*s); Cam v = FIM(); v.z *= mix(1.16, 1, e)*mix(1, .80, f); Mat m = mat(v);
  simbolo(q, m, 1); nome(q, m, 1); desfocar(q, q->tinta, Z1*(30*pow(1 - e, 1.15) + 24*pow(f, 1.3)));
  double op = suave(faixa(a, 0, .55))*(1 - suave(faixa(s, .15, 1)));
  if (op < 1) for (int y = q->y0; y <= q->y1; y++) for (int x = q->x0; x <= q->x1; x++) q->tinta[(size_t)y*W + x] *= (float)op;
}

/* ---- meio de vídeo: a logo está em tela do primeiro ao último quadro, e o último encosta no primeiro ---- */
/* Pulso: um impulso percorre a onda, com um rastro que afina */
static void pulso(Quadro *q, double t, int c) {
  Mat m = mat(CASA()); simbolo(q, m, 1); if (!SO) nome(q, m, 1); (void)c;
  double u = faixa(t, .7, 2.9); if (u <= 0 || u >= 1) return; double RA = 230, cab = mix(-14, COMP + RA + 14, u*u*(3-2*u)*.55 + u*.45), A, B, C, D, E, F, z = m.a, lw = LARG[NP/2]*.62;
  volta(m, &A, &B, &C, &D, &E, &F); limpar(&q->t); for (int g = 0; g < NS; g++) grupo(&q->t, m, g); limpar(&q->t2); retangulo(&q->t2, m, 0, 0, 264, 264, 26.7, 24.4);
  double k = lim(cab/COMP, 0, 1)*(NP-1); int i = (int)fmin(k, NP-2); k -= i; double hx = mix(CAMI[2*i], CAMI[2*i+2], k), hy = mix(CAMI[2*i+1], CAMI[2*i+3], k);
  for (int y = q->t2.y0; y <= q->t2.y1; y++) { float *l1 = q->t.ac + (size_t)y*(W+2), *l2 = q->t2.ac + (size_t)y*(W+2); double a1 = 0, a2 = 0;
    for (int x = q->t.x0 < q->t2.x0 ? q->t.x0 : q->t2.x0; x <= q->t2.x1 + 1 && x < W; x++) { a1 += l1[x]; a2 += l2[x]; double canal = lim(fabs(a2) - fabs(a1), 0, 1); if (canal <= 0) continue;
      double wx = A*(x+.5) + C*(y+.5) + E, wy = B*(x+.5) + D*(y+.5) + F, v = 0; if (campo(DCAN, wx, wy) > 1) continue;
      for (int b = 0; b < 2; b++) { double s = campo(b ? S2 : S1, wx, wy), d = campo(b ? D2 : D1, wx, wy), at = (cab - s)/RA; if (at < 0 || at > 1) continue; double r = lw*pow(1 - at, .8); v = fmax(v, lim((r - d)*z + .5, 0, 1)*lim(r*z*1.2, 0, 1)); }
      if (cab <= COMP) v = fmax(v, lim((lw - hypot(wx-hx, wy-hy))*z + .5, 0, 1));
      if (v > 0) SOBRE(q->cor, v*canal); } }
}
/* Recolhe: o nome entra no símbolo, o símbolo fica no centro, e o nome volta */
static void recolhe(Quadro *q, double t, int c) {
  (void)c; double r = 1 - inout(faixa(t, .6, 1.55)) + inout(faixa(t, 2.75, 3.75)); Mat m = mat(entre(SIMB(GRANDE), FIM(), r)); simbolo(q, m, 1); nome_abre(q, m, r);
}
/* Respira: a onda afina até um fio e volta; o quadrado e o nome ficam parados */
static void respira(Quadro *q, double t, int c) {
  (void)c; double u = faixa(t, .5, 3.5); Mat m = mat(CASA()); Forma f = PRONTO; f.abre = 1 - .80*suave(u < .5 ? 2*u : 2 - 2*u);
  if (f.abre < .9995) forma(q, m, f, q->tinta, 1); else simbolo(q, m, 1); if (!SO) nome(q, m, 1);
}
/* Mergulho: a câmera entra na onda, percorre a volta e sai; as margens nunca saem do quadro */
static void mergulho(Quadro *q, double t, int c) {
  (void)c; double e = inout(faixa(t, .5, 2.3))*(1 - inout(faixa(t, 3.3, 5.1))), an = suave(faixa(t, 1.0, 4.6)); double zi = fmin(W, H)/46.0;
  double s = mix(.30, .74, an)*(NP-1); int i = (int)s; double k = s - i, x = mix(CAMI[2*i], CAMI[2*i+2], k), y = mix(CAMI[2*i+1], CAMI[2*i+3], k), z0 = CASA().z, z = z0*pow(zi/z0, e), h = (1/z - 1/z0)/(1/zi - 1/z0);
  Cam v = {mix(CASA().cx, x, h), mix(132, y, h), z, 0}; Mat m = mat(v); simbolo(q, m, 1); if (!SO) nome(q, m, 1);
}

static const Cena CENAS[] = {
  {"traco",    {5.5, 3.0}, 0, traco,    {{2.58, 4.16}, {1.35, 2.24}}, 8},
  {"ponto",    {5.4, 3.0}, 0, ponto,    {{2.60, 4.20}, {1.42, 2.20}}, 8},
  {"cursor",   {5.1, 2.9}, 0, cursor,   {{9, 9}, {9, 9}}, 8},
  {"recuo",    {5.0, 2.9}, 0, recuo,    {{2.62, 4.08}, {1.37, 2.33}}, 14},
  {"foco",     {4.2, 2.2}, 0, foco,     {{1.62, 3.43}, {.74, 1.73}}, 4},
  {"pulso",    {4.0, 4.0}, 1, pulso,    {{0, .6}, {0, .6}}, 8, 2.92},
  {"recolhe",  {4.4, 4.4}, 1, recolhe,  {{0, .58}, {0, .58}}, 8, 3.78},
  {"respira",  {4.0, 4.0}, 1, respira,  {{0, .48}, {0, .48}}, 8, 3.52},
  {"mergulho", {5.6, 5.6}, 1, mergulho, {{0, .48}, {0, .48}}, 12, 5.12},
};
static void cor(double *o, int hex) { o[0] = (hex >> 16 & 255)/255.0; o[1] = (hex >> 8 & 255)/255.0; o[2] = (hex & 255)/255.0; }

static void yuv(const double *p, float *o) { double Y = .2126*p[0] + .7152*p[1] + .0722*p[2]; o[0] = Y; o[1] = (p[2]-Y)/1.8556; o[2] = (p[0]-Y)/1.5748; }

int main(int n, char **v) {
  if (n < 8) { fprintf(stderr, "uso: sting geometria.bin cena completa|curta largura altura preto|verde|branco yuv|yuv8|alfa [quadro]\n"); return 2; }
  ler(v[1]); char *h = strchr(v[2], '-'); if (h && !strcmp(h, "-simbolo")) { SO = 1; *h = 0; }
  const Cena *ce = 0; for (size_t i = 0; i < sizeof CENAS/sizeof *CENAS; i++) if (!strcmp(CENAS[i].nome, v[2])) ce = &CENAS[i];
  if (!ce) { fprintf(stderr, "cena desconhecida: %s\n", v[2]); return 2; }
  int curta = !strcmp(v[3], "curta"); W = atoi(v[4]); H = atoi(v[5]); int alfa = !strcmp(v[7], "alfa"), oito = !strcmp(v[7], "yuv8"), so = n > 8 ? atoi(v[8]) : -1;
  double r = (double)W/H, lw = r > 1.5 ? .36 : r > .95 ? .56 : r > .7 ? .60 : .66; Z1 = W*lw/LOGO_W;
  double fu[3], ti[3], ac[3]; int br = !strcmp(v[6], "branco"); cor(fu, br ? 0xFFFFFF : !strcmp(v[6], "verde") ? 0x00352F : 0x050807); cor(ti, br ? 0x000000 : 0xFFFFFF); cor(ac, br ? 0x00594F : 0xCEDC00);
  float yf[3], yt[3], ya[3]; yuv(fu, yf); yuv(ti, yt); yuv(ac, ya);
  int total = (int)round(ce->dur[curta]*FPS); if (so < 0) fprintf(stderr, "quadros %d\n", total); size_t P = (size_t)W*H;
  #pragma omp parallel
  {
    Quadro q; memset(&q, 0, sizeof q); q.tinta = calloc(P, 4); q.cor = calloc(P, 4); q.t.ac = calloc((size_t)(W+2)*H, 4); q.t2.ac = calloc((size_t)(W+2)*H, 4); q.t.x0 = q.t2.x0 = W; q.t.x1 = q.t2.x1 = -1; q.t.y0 = q.t2.y0 = H; q.t.y1 = q.t2.y1 = -1;
    float *st = calloc(P, 4), *sc = calloc(P, 4); uint16_t *o = malloc(alfa ? P*8 : P*3); float *U = malloc(P*4), *V = malloc(P*4); int pronto = 0;
    #pragma omp for ordered schedule(static, 1)
    for (int f = 0; f < total; f++) {
      if (so >= 0 && f != so) continue;
      double t0 = (double)f/FPS; int quieto = (t0 >= ce->parado[curta][0] && t0 <= ce->parado[curta][1]) || (ce->laco && t0 >= ce->fim), K = quieto ? 1 : ce->sub*(W > 2000 || H > 2000 ? 2 : 1);
      if (!(quieto && pronto)) { pronto = quieto;
      memset(st, 0, P*4); memset(sc, 0, P*4);
      for (int s = 0; s < K; s++) { /* obturador de 180 graus, centrado no quadro */
        double t = t0 + (K > 1 ? ((s + .5)/K - .5)*.5/FPS : 0); q.x0 = W; q.y0 = H; q.x1 = q.y1 = -1; ce->f(&q, t, curta);
        for (int y = q.y0; y <= q.y1; y++) { size_t a = (size_t)y*W; for (int x = q.x0; x <= q.x1; x++) { st[a+x] += q.tinta[a+x]/K; sc[a+x] += q.cor[a+x]/K; } memset(q.tinta + a + q.x0, 0, 4L*(q.x1-q.x0+1)); memset(q.cor + a + q.x0, 0, 4L*(q.x1-q.x0+1)); }
      }
      if (alfa) { for (size_t i = 0; i < P; i++) { double c = fmin(sc[i], 1), a = c + st[i]*(1-c); for (int k = 0; k < 3; k++) o[i*4+k] = (uint16_t)(65535*(a > 1e-6 ? (ac[k]*c + ti[k]*st[i]*(1-c))/a : ti[k]) + .5); o[i*4+3] = (uint16_t)(65535*fmin(a, 1) + .5); } }
      else {
        /* a mistura é linear, então basta interpolar as três cores já em Y, U e V */
        #pragma omp simd
        for (size_t i = 0; i < P; i++) { float a = st[i], b = sc[i], Y = yf[0] + (yt[0]-yf[0])*a, u = yf[1] + (yt[1]-yf[1])*a, w = yf[2] + (yt[2]-yf[2])*a; o[i] = (uint16_t)(64.5f + 876*(Y + (ya[0]-Y)*b)); U[i] = u + (ya[1]-u)*b; V[i] = w + (ya[2]-w)*b; }
        uint16_t *u = o + P, *w = u + P/4;
        for (int y = 0; y < H/2; y++) for (int x = 0; x < W/2; x++) { size_t a = (size_t)2*y*W + 2*x; int e = x ? -1 : 0; /* croma alinhado à esquerda, como o H.264 espera */
          #define CR(M) ((M[a+e] + 2*M[a] + M[a+1] + M[a+W+e] + 2*M[a+W] + M[a+W+1])/8)
          u[(size_t)y*(W/2) + x] = (uint16_t)(512 + 896*CR(U) + .5); w[(size_t)y*(W/2) + x] = (uint16_t)(512 + 896*CR(V) + .5); }
        if (oito) { uint8_t *b = (uint8_t *)o; for (size_t i = 0; i < P*3/2; i++) b[i] = (uint8_t)((o[i] + 2) >> 2); } /* arredonda: cortar tiraria a cor da marca */
      }
      }
      #pragma omp ordered
      fwrite(o, 1, alfa ? P*8 : oito ? P*3/2 : P*3, stdout);
    }
  }
  return 0;
}
