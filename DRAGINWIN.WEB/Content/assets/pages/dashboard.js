!function (e) {
    "use strict";
    var a = function () {};
    a.prototype.createAreaChart = function (e, a, r, t, i, o, b, s) {
        Morris.Area({
            element: e,
            pointSize: 0,
            lineWidth: 1,
            data: t,
            xkey: i,
            ykeys: o,
            labels: b,
            resize: !0,
            gridLineColor: "#eee",
            hideHover: "auto",
            lineColors: s,
            fillOpacity: .9,
            behaveLikeLine: !0
        })
    },
    a.prototype.createDonutChart = function (e, a, r) {
        Morris.Donut({
            element: e,
            data: a,
            resize: !0,
            colors: r
        })
    },
    a.prototype.createStackedChart = function (e, a, r, t, i, o) {
        Morris.Bar({
            element: e,
            data: a,
            xkey: r,
            ykeys: t,
            stacked: !0,
            labels: i,
            hideHover: "auto",
            resize: !0,
            gridLineColor: "#eee",
            barColors: o
        })
    },
    e("#sparkline").sparkline([8, 6, 4, 7, 10, 12, 7, 4, 9, 12, 13, 11, 12], {
        type: "bar",
        height: "134",
        barWidth: "10",
        barSpacing: "7",
        barColor: "#3eb7ba"
    }),
	
	
	
	
    a.prototype.init = function () {
        this.createAreaChart("morris-area-example", 0, 0, [
				{
                    y: "5",
                    a: 2
                }, 
				{
                    y: "10",
                    a: 8
                }, 
				{
                    y: "15",
                    a: 22
                }, 
				{
                    y: "20",
                    a: 25
                }, 
				{
                    y: "25",
                    a: 30
                }, 
				{
                    y: "30",
                    a: 32
                }, 
            ], "y", ["a"], ["Visitors "], ["#36508b"]);
			
			
        this.createDonutChart("morris-donut-example", [{
                    label: "Badge 1",
                    value: 26
                }, {
                    label: "Badge 2",
                    value: 15
                }, {
                    label: "Badge 3",
                    value: 40
                }
            ], ["#f0f1f4", "#3eb7ba", "#36508b"]);
			
			
			
			
			

        this.createStackedChart("morris-bar-stacked", [{
                    y: "5",
                    a: 2,
                }, {
                    y: "10",
                    a: 2
                }, {
                    y: "15",
                    a: 1
                }, {
                    y: "20",
                    a: 1
                }, {
                    y: "25",
                    a: 0
                }, {
                    y: "30",
                    a: 3
                }, 
            ], "y", ["a"], ["New User"], ["#36508b", "#f0f1f4"])
    },
    e.Dashboard = new a,
    e.Dashboard.Constructor = a
}
(window.jQuery), function (e) {
    "use strict";
    window.jQuery.Dashboard.init()
}
();