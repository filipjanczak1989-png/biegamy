#include <assert.h>
#include <errno.h>
#include <sys/resource.h>
#include <fcntl.h>
#include <netinet/in.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
#include <sqlite3.h>
static void fill(char *path, int expected){
  char buf[4096]={0};
  int f=open(path,O_CREAT|O_WRONLY,0600); assert(f>=0);
  int n=0;
  while(n<=expected && write(f,buf,sizeof buf)==sizeof buf)n+=sizeof buf;
  assert(n==expected && errno==ENOSPC);
  close(f);
}
int main(int argc,char **v){
  assert(argc==2 && getppid()==1 && !access("/cg/test/cpu.max",F_OK));
  setbuf(stdout,NULL);
  if(!strcmp(v[1],"cpu")){
    while(clock()<CLOCKS_PER_SEC/3){}
    return 0;
  }
  if(!strcmp(v[1],"ram")){
    volatile char *m=malloc(32<<20); assert(m);
    for(int i=0;i<32<<20;i+=4096)m[i]=1;
    return 0;
  }
  if(!strcmp(v[1],"pids")){
    int p[3];
    for(int i=0;i<3;i++){p[i]=fork(); assert(p[i]>=0); if(!p[i]){sleep(3);_exit(0);}}
    assert(fork()==-1 && errno==EAGAIN);
    for(int i=0;i<3;i++){kill(p[i],SIGKILL);waitpid(p[i],NULL,0);}
    return 0;
  }
  assert(!setgid(65534) && !setuid(65534));
  assert(open("/sentinel",O_RDWR)<0 && errno==EACCES);
  puts("PASS forbidden write");
  int a=socket(AF_INET,SOCK_STREAM,0),b=socket(AF_INET,SOCK_STREAM,0);
  struct sockaddr_in addr={.sin_family=AF_INET,.sin_port=htons(18443)};
  assert(!bind(a,(void*)&addr,sizeof addr) && !listen(a,2));
  assert(bind(b,(void*)&addr,sizeof addr)<0 && errno==EADDRINUSE);
  int alive=0; socklen_t len=sizeof alive;
  assert(!getsockopt(a,SOL_SOCKET,SO_ACCEPTCONN,&alive,&len) && alive);
  puts("PASS port conflict");
  pid_t limiter=fork();assert(limiter>=0);
  if(!limiter){
    struct rlimit max={8192,8192};
    assert(!setrlimit(RLIMIT_FSIZE,&max));
    signal(SIGXFSZ,SIG_IGN);
    int h=open("/logs/limit",O_CREAT|O_WRONLY,0600);
    assert(h>=0 && lseek(h,8192,SEEK_SET)==8192);
    assert(write(h,"x",1)<0 && errno==EFBIG);
    _exit(0);
  }
  int result;assert(waitpid(limiter,&result,0)==limiter && result==0);
  puts("PASS write size cap");
  fill("/logs/growth",65536);
  sqlite3 *db;
  assert(!sqlite3_open("/data/db",&db));
  assert(!sqlite3_exec(db,"CREATE TABLE live(v); INSERT INTO live VALUES(42);",0,0,0));
  assert(!sqlite3_close(db));
  puts("PASS log cap, data writable");
  pid_t p=fork();assert(p>=0);
  if(!p){
    assert(!sqlite3_open("/data/db",&db));
    assert(!sqlite3_exec(db,"BEGIN IMMEDIATE; DROP TABLE live;",0,0,0));
    assert(sqlite3_exec(db,"INSERT INTO missing VALUES(0)",0,0,0)==SQLITE_ERROR);
    kill(getpid(),SIGKILL);
  }
  int st;assert(waitpid(p,&st,0)==p && WIFSIGNALED(st) && WTERMSIG(st)==SIGKILL);
  assert(!sqlite3_open("/data/db",&db));
  sqlite3_stmt *s;
  assert(!sqlite3_prepare_v2(db,"SELECT v FROM live",-1,&s,NULL));
  assert(sqlite3_step(s)==SQLITE_ROW && sqlite3_column_int(s,0)==42);
  sqlite3_finalize(s);
  puts("PASS crash, restart, migration rollback");
  char buf[4096]={0}; int f=open("/data/full",O_CREAT|O_WRONLY,0600);
  for(int i=0;i<513;i++)if(write(f,buf,4096)<0)break;
  assert(write(f,buf,4096)==-1 && errno==ENOSPC);close(f);
  assert(sqlite3_exec(db,"INSERT INTO live VALUES(zeroblob(3145728))",0,0,0)!=SQLITE_OK);
  assert(!unlink("/data/full"));
  assert(!sqlite3_prepare_v2(db,"SELECT v FROM live",-1,&s,NULL));
  assert(sqlite3_step(s)==SQLITE_ROW && sqlite3_column_int(s,0)==42);
  puts("PASS disk full and old state");
  sqlite3_finalize(s);sqlite3_close(db);
  int i;
  for(i=0;i<300;i++){
    char name[32]; snprintf(name,sizeof name,"/data/test%d",i);
    int h=open(name,O_CREAT|O_WRONLY,0600);
    if(h<0){assert(errno==ENOSPC);break;}
    close(h);
  }
  assert(i>240 && i<256);
  puts("PASS inode cap");
  return 0;
}
