#include <algorithm>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <limits>
#include <queue>
#include <set>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

const int INF = numeric_limits<int>::max()/2;
struct Place { string service, name; };
struct Road { int a,b,minutes; char direction; };
struct Edge { int to,cost; };
using Graph = vector<vector<Edge>>;
struct City {
    vector<Place> places;
    vector<Road> roads;
    bool load() {
        ifstream in("city.txt");
        string line,extra;
        int n,x,y;
        if(!getline(in,line)) return false;
        istringstream header(line);
        if(!(header>>n) || n<1 || n>1000 || (header>>extra)) return false;
        const set<string> services={"Ambulance","Fire","Police","-"};
        for(int i=0;i<n;i++){
            Place p;
            if(!getline(in,line)) return false;
            istringstream row(line);
            if(!(row>>x>>y>>p.service) || x<0 || x>840 || y<0 || y>632 ||
               !services.count(p.service) || !getline(row>>ws,p.name) ||
               p.name.find_first_of("<>&")!=string::npos) return false;
            if(p.name.back()=='\r') p.name.pop_back();
            places.push_back(p);
        }
        set<pair<int,int>> arcs;
        while(getline(in,line)){
            if(line.find_first_not_of(" \t\r")==string::npos) continue;
            istringstream row(line);
            Road r;
            if(!(row>>r.a>>r.b>>r.minutes>>r.direction) || (row>>extra) ||
               min(r.a,r.b)<0 || max(r.a,r.b)>=n || r.a==r.b ||
               r.minutes<1 || r.minutes>100000 ||
               (r.direction!='B' && r.direction!='F')) return false;
            if(!arcs.insert({r.a,r.b}).second) return false;
            if(r.direction=='B' && !arcs.insert({r.b,r.a}).second) return false;
            roads.push_back(r);
        }
        return !roads.empty();
    }
    Graph graph(const set<int>& blocked,const set<int>& slow) const {
        Graph g(places.size());
        for(int i=0;i<int(roads.size());i++){
            // Both directions share a road ID, so one closure removes both edges.
            if(blocked.count(i)) continue;
            Road r=roads[i];
            int cost=r.minutes+(slow.count(i)?5:0);
            g[r.a].push_back({r.b,cost});
            if(r.direction=='B') g[r.b].push_back({r.a,cost});
        }
        return g;
    }
};

struct Result { vector<int> dist,prev; };
Result dijkstra(const Graph& g,int start){
    int n=g.size();
    Result r{vector<int>(n,INF),vector<int>(n,-1)};
    vector<bool> done(n,false);
    r.dist[start]=0;
    for(int step=0;step<n;step++){
        // With 20 locations, a scan keeps the minimum selection simple.
        int u=-1;
        for(int i=0;i<n;i++)
            if(!done[i] && r.dist[i]<INF && (u<0 || r.dist[i]<r.dist[u])) u=i;
        if(u<0) break; // No remaining location is reachable from this start.
        done[u]=true;
        for(auto edge:g[u]){
            int candidate=r.dist[u]+edge.cost;
            if(candidate<r.dist[edge.to]){
                r.dist[edge.to]=candidate;
                r.prev[edge.to]=u;
            }
        }
    }
    return r;
}

vector<int> unreachable(const Graph& g,int start){
    vector<bool> seen(g.size(),false);
    queue<int> q;
    q.push(start);
    seen[start]=true;
    while(!q.empty()){
        int u=q.front(); q.pop();
        for(auto edge:g[u]) if(!seen[edge.to]){
            seen[edge.to]=true;
            q.push(edge.to);
        }
    }
    vector<int> lost;
    for(int i=0;i<int(g.size());i++) if(!seen[i]) lost.push_back(i);
    return lost;
}

#ifndef TESTING
int number(string prompt,int maxValue){
    string line;
    while(cout<<prompt && getline(cin,line)){
        istringstream input(line);
        int value; string extra;
        if(input>>value && !(input>>extra) && value>=0 && value<=maxValue) return value;
        cout<<"Enter a whole number from 0 to "<<maxValue<<".\n";
    }
    exit(0);
}

void display(const City& city,const Graph& g,int s,int t){
    auto r=dijkstra(g,s);
    if(r.dist[t]==INF) cout<<"No route\n";
    else {
        // The previous stops lead from the incident back to the starting point.
        vector<int> path;
        for(int i=t;i!=-1;i=r.prev[i]) path.push_back(i);
        reverse(path.begin(),path.end());
        cout<<r.dist[t]<<" min | ";
        for(int i:path) cout<<city.places[i].name<<(i==t?"\n":" -> ");
    }
    auto lost=unreachable(g,s);
    cout<<"Unreachable locations ("<<lost.size()<<")";
    for(int i:lost) cout<<" | "<<city.places[i].name;
    cout<<"\n";
}

int main(){
    City city;
    if(!city.load()){cerr<<"Could not read the map. Run the program from the folder containing city.txt and check the map entries.\n";return 1;}
    set<int> blocked,slow;
    for(;;){
        cout<<"\nRescueGrid | Emergency route planner\n1 Plan a route   2 Close or reopen a road   3 Add or remove traffic (+5 min)   4 Reset roads   0 Exit\n";
        int action=number("> ",4);
        if(!action) return 0;
        if(action==4){blocked.clear();slow.clear();continue;}
        if(action==1){
            for(int i=0;i<int(city.places.size());i++)
                cout<<i<<" "<<city.places[i].name<<" ("<<city.places[i].service<<")\n";
            int s=number("Starting location ID: ",city.places.size()-1);
            int t=number("Incident location ID: ",city.places.size()-1);
            cout<<"All roads open: "; display(city,city.graph({},{}),s,t);
            cout<<"Current conditions: "; display(city,city.graph(blocked,slow),s,t);
        } else {
            for(int i=0;i<int(city.roads.size());i++){
                Road r=city.roads[i];
                cout<<i<<" "<<city.places[r.a].name<<(r.direction=='B'?" <-> ":" -> ")
                    <<city.places[r.b].name<<" "<<r.minutes<<" min"
                    <<(blocked.count(i)?" CLOSED":slow.count(i)?" SLOW":"")<<"\n";
            }
            int id=number("Road ID: ",city.roads.size()-1);
            // A road can be closed or delayed. Selecting the same condition clears it.
            auto& chosen=action==2?blocked:slow;
            if(!chosen.erase(id)){blocked.erase(id);slow.erase(id);chosen.insert(id);}
        }
    }
}
#endif
