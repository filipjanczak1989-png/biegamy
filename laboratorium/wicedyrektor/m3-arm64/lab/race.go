package main

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"io"
	"net"
	"os"
	"sort"
	"sync"
	"syscall"
	"time"
)

func must(e error) {
	if e != nil {
		panic(e)
	}
}
func main() {
	if os.Args[1] == "one" {
		must(syscall.Chroot("/one"))
		must(os.Chdir("/app"))
		must(syscall.Setgroups([]int{}))
		must(syscall.Setgid(1000))
		must(syscall.Setuid(1000))
		must(syscall.Exec("/usr/local/bin/node", append([]string{"node", "--max-old-space-size=256", "--max-semi-space-size=2", "--optimize-for-size"}, os.Args[2:]...), []string{"ONE_HOST=one.test.ts.net", "ONE_USERS=test", "ONE_DATA=/state", "TZ=Europe/Warsaw"}))
	}
	const listeners = 32
	const frames = 100
	const count = 500
	const tick = 100 * time.Millisecond
	l, e := net.Listen("tcp4", "127.0.0.1:0")
	must(e)
	connect := func() (net.Conn, net.Conn) {
		c, e := net.Dial("tcp4", l.Addr().String())
		must(e)
		s, e := l.Accept()
		must(e)
		return c, s
	}
	var wg sync.WaitGroup
	var delay [listeners * frames]int
	var audio []net.Conn
	start := time.Now().Add(400 * time.Millisecond)
	for j := 0; j < listeners; j++ {
		c, s := connect()
		audio = append(audio, s)
		wg.Add(1)
		go func(j int) {
			defer wg.Done()
			buf := make([]byte, 1600)
			for i := 0; i < frames; i++ {
				_, e := io.ReadFull(c, buf)
				must(e)
				if int(binary.BigEndian.Uint32(buf)) != i {
					panic("frame")
				}
				delay[j*frames+i] = int(time.Since(start.Add(tick * time.Duration(i))).Microseconds())
			}
		}(j)
	}
	wg.Add(1)
	go func() {
		defer wg.Done()
		buf := make([]byte, 1600)
		for i := 0; i < frames; i++ {
			time.Sleep(time.Until(start.Add(tick * time.Duration(i))))
			binary.BigEndian.PutUint32(buf, uint32(i))
			for _, s := range audio {
				_, e := s.Write(buf)
				must(e)
			}
		}
	}()
	c, s := connect()
	path := "/disk/" + os.Args[1]
	f, e := os.Create(path)
	must(e)
	var records [count * 128]byte
	wg.Add(1)
	go func() {
		defer wg.Done()
		var ranks []int
		for i := 0; i < count; i++ {
			b := records[i*128 : (i+1)*128]
			_, e := io.ReadFull(s, b)
			must(e)
			if int(binary.BigEndian.Uint32(b)) != i {
				panic("id")
			}
			_, e = f.Write(b)
			must(e)
			must(f.Sync())
			ranks = append(ranks, int(binary.BigEndian.Uint32(b[4:])))
			sort.Ints(ranks)
			_, e = s.Write(b[:4])
			must(e)
		}
	}()
	var latency []int
	buf := make([]byte, 128)
	ack := make([]byte, 4)
	for i := 0; i < count; i++ {
		due := start.Add(time.Duration(i) * 20 * time.Millisecond)
		time.Sleep(time.Until(due))
		binary.BigEndian.PutUint32(buf, uint32(i))
		binary.BigEndian.PutUint32(buf[4:], uint32(1000+(i*137)%499))
		_, e := c.Write(buf)
		must(e)
		_, e = io.ReadFull(c, ack)
		must(e)
		if !bytes.Equal(ack, buf[:4]) {
			panic("ack")
		}
		latency = append(latency, int(time.Since(due).Microseconds()))
	}
	wg.Wait()
	must(f.Close())
	read, e := os.ReadFile(path)
	must(e)
	if !bytes.Equal(records[:], read) {
		panic("disk")
	}
	sort.Ints(latency)
	sort.Ints(delay[:])
	fmt.Printf("RESULT %s records=500 p95_us=%d p99_us=%d worst_us=%d frames=%d max_delay_us=%d late250=%d\n", os.Args[1], latency[474], latency[494], latency[499], len(delay), delay[len(delay)-1], len(delay)-sort.SearchInts(delay[:], 250001))
}
