/* 파이썬 의 JIT Tokenizer */
%option noyywrap noinput nounput yylineno nodefault never-interactive

%{
#include <stdio.h>

#define TOKEN(kind) printf("%s: %s\n", yytext, kind)

static int error_count = 0;
%}

DIGIT        [0-9]
IDENT        [a-zA-z_][a-zA-Z0-9_]*
EXPONENT     [eE][+-]?{DIGIT}+
FLOAT        (({DIGIT}+\.{DIGIT}*|\.{DIGIT}+){EXPONENT}?|{DIGIT}+{EXPONENT})
DQSTRING     \"([^\"\\\r\n]|\\[^\r\n])*\"
SQSTRING     \'([^\'\\\r\n]|\\[^\r\n])*\'
KEYWORD      (False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)

%%

[ \t\r\n\f\v]+       { }
#[^\r\n]*             { }
\\\r?\n               { }

{KEYWORD}             { TOKEN("KEYWORD"); }
{IDENT}               { TOKEN("IDENTIFIER"); }
{FLOAT}               { TOKEN("FLOAT"); }
{DIGIT}+              { TOKEN("INTEGER"); }
{DQSTRING}|{SQSTRING} { TOKEN("STRING"); }

"**="                 { TOKEN("POWER_ASSIGN"); }
"//="                 { TOKEN("FLOOR_DIV_ASSIGN"); }
"<<="                 { TOKEN("LSHIFT_ASSIGN"); }
">>="                 { TOKEN("RSHIFT_ASSIGN"); }
"+="                  { TOKEN("PLUS_ASSIGN"); }
"-="                  { TOKEN("MINUS_ASSIGN"); }
"*="                  { TOKEN("MULTIPLY_ASSIGN"); }
"/="                  { TOKEN("DIVIDE_ASSIGN"); }
"%="                  { TOKEN("MODULO_ASSIGN"); }
"@="                  { TOKEN("MATMUL_ASSIGN"); }
"&="                  { TOKEN("BIT_AND_ASSIGN"); }
"|="                  { TOKEN("BIT_OR_ASSIGN"); }
"^="                  { TOKEN("BIT_XOR_ASSIGN"); }

"=="                  { TOKEN("EQ"); }
"!="                  { TOKEN("NE"); }
"<="                  { TOKEN("LE"); }
">="                  { TOKEN("GE"); }
"<"                   { TOKEN("LT"); }
">"                   { TOKEN("GT"); }
"="                   { TOKEN("ASSIGN"); }
":="                  { TOKEN("WALRUS"); }

"**"                  { TOKEN("POWER"); }
"//"                  { TOKEN("FLOOR_DIV"); }
"<<"                  { TOKEN("LSHIFT"); }
">>"                  { TOKEN("RSHIFT"); }
"+"                   { TOKEN("PLUS"); }
"-"                   { TOKEN("MINUS"); }
"*"                   { TOKEN("MULTIPLY"); }
"/"                   { TOKEN("DIVIDE"); }
"%"                   { TOKEN("MODULO"); }
"@"                   { TOKEN("MATMUL"); }
"&"                   { TOKEN("BIT_AND"); }
"|"                   { TOKEN("BIT_OR"); }
"^"                   { TOKEN("BIT_XOR"); }
"~"                   { TOKEN("BIT_NOT"); }

"("                   { TOKEN("LPAREN"); }
")"                   { TOKEN("RPAREN"); }
"["                   { TOKEN("LBRACKET"); }
"]"                   { TOKEN("RBRACKET"); }
"{"                   { TOKEN("LBRACE"); }
"}"                   { TOKEN("RBRACE"); }
","                   { TOKEN("COMMA"); }
":"                   { TOKEN("COLON"); }
";"                   { TOKEN("SEMICOLON"); }
"..."                 { TOKEN("ELLIPSIS"); }
"."                   { TOKEN("DOT"); }
"->"                  { TOKEN("ARROW"); }

[\"\']                {
                          fprintf(stderr, "line %d: unterminated string\n", yylineno);
                          ++error_count;
                      }
.                     {
                          fprintf(stderr, "line %d: invalid character '%s'\n",
                                  yylineno, yytext);
                          ++error_count;
                      }

%%

int main(void)
{
    yylex();
    return error_count ? 1 : 0;
}
