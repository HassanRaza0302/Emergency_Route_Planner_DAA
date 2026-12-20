#define TESTING
#include "../planner.cpp"
#include <cassert>
int main(){
    City c;
    assert(c.load());
    int n=c.places.size();
    // Floyd-Warshall gives us a separate travel time to check for every pair.
    for(int id=0;id<200;id++){
        set<int> closed,slow;
        if(id>=1 && id<=35) closed.insert(id-1);
        if(id==36) closed={15,30};
        if(id>=37 && id<72) slow.insert(id-37);
        if(id==72) slow={5,23,10};
        // A fixed sequence makes mixed closure and traffic failures reproducible.
        unsigned int seed=id;
        if(id>72) for(int i=0;i<int(c.roads.size());i++){
            seed=1664525u*seed+1013904223u;
            int choice=(seed>>16)%10;
            if(id==73 || choice<3) closed.insert(i);
            else if(choice<6) slow.insert(i);
        }
        auto g=c.graph(closed,slow);
        vector<vector<int>> d(n,vector<int>(n,INF));
        for(int i=0;i<n;i++){
            d[i][i]=0;
            for(auto e:g[i]) d[i][e.to]=e.cost;
        }
        for(int k=0;k<n;k++)
            for(int i=0;i<n;i++)
                for(int j=0;j<n;j++)
                    d[i][j]=min(d[i][j],d[i][k]+d[k][j]);
        for(int s=0;s<n;s++){
            auto result=dijkstra(g,s);
            assert(result.dist==d[s]);
            auto lost=unreachable(g,s);
            for(int t=0;t<n;t++){
                assert((find(lost.begin(),lost.end(),t)!=lost.end())==(d[s][t]==INF));
                if(d[s][t]!=INF){
                    int cost=0,v=t,steps=0;
                    while(v!=s){
                        int u=result.prev[v];
                        assert(u>=0 && ++steps<n);
                        auto edge=find_if(g[u].begin(),g[u].end(),[v](Edge e){return e.to==v;});
                        assert(edge!=g[u].end());
                        cost+=edge->cost;
                        v=u;
                    }
                    assert(cost==d[s][t]);
                }
                cout<<(d[s][t]==INF?-1:d[s][t])<<" ";
            }
        }
    }
    assert(dijkstra(c.graph({},{5,23,10}),1).dist[13]>11);
}
